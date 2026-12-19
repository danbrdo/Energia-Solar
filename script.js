// =====================================================
// CONFIGURAÇÕES PRINCIPAIS
// =====================================================
const SCRIPT_URL = 'SUA_URL_DO_APPS_SCRIPT_AQUI';
const WHATSAPP_NUMBER = '5511999999999'; // Coloque seu número com DDI+DDD (ex.: 5519999999999)
const TARIFA_MEDIA_KWH = 0.90; // Usado se o cliente não informar o kWh

// =====================================================
// CAPTURA AUTOMÁTICA DE UTMs (ORIGEM DO LEAD)
// =====================================================
(function capturarUTMs() {
  const params = new URLSearchParams(window.location.search);
  const utmSource = document.getElementById('utm_source');
  const utmCampaign = document.getElementById('utm_campaign');
  if (utmSource) utmSource.value = params.get('utm_source') || 'direto';
  if (utmCampaign) utmCampaign.value = params.get('utm_campaign') || '';
})();

// =====================================================
// CARROSSEL DE IMAGENS
// =====================================================
const slides = document.querySelectorAll('.carousel-slide');
const dots = document.querySelectorAll('.dot');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');

let currentSlide = 0;
let autoSlideInterval;

function showSlide(index) {
  if (!slides.length) return;
  if (index >= slides.length) currentSlide = 0;
  else if (index < 0) currentSlide = slides.length - 1;
  else currentSlide = index;

  slides.forEach((slide, i) => {
    slide.classList.toggle('active', i === currentSlide);
  });
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === currentSlide);
  });
}

function nextSlide() {
  showSlide(currentSlide + 1);
}

function prevSlide() {
  showSlide(currentSlide - 1);
}

function resetAutoSlide() {
  clearInterval(autoSlideInterval);
  autoSlideInterval = setInterval(nextSlide, 5000);
}

if (prevBtn && nextBtn) {
  prevBtn.addEventListener('click', () => { prevSlide(); resetAutoSlide(); });
  nextBtn.addEventListener('click', () => { nextSlide(); resetAutoSlide(); });
}

dots.forEach((dot) => {
  dot.addEventListener('click', () => {
    showSlide(Number(dot.dataset.index));
    resetAutoSlide();
  });
});

if (slides.length) resetAutoSlide();

// =====================================================
// MÁSCARA DE TELEFONE / WHATSAPP
// =====================================================
const telefoneInput = document.getElementById('telefone');
if (telefoneInput) {
  telefoneInput.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 10) {
      v = v.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
    } else if (v.length > 6) {
      v = v.replace(/^(\d{2})(\d{4})(\d{0,4})$/, '($1) $2-$3');
    } else if (v.length > 2) {
      v = v.replace(/^(\d{2})(\d{0,5})$/, '($1) $2');
    } else if (v.length > 0) {
      v = v.replace(/^(\d{0,2})$/, '($1');
    }
    e.target.value = v;
  });
}

// =====================================================
// ESTIMATIVA RÁPIDA (PÓS-ENVIO)
// =====================================================
function calcularEstimativa(valorPago, consumoInformado) {
  const kwh = consumoInformado > 0 ? consumoInformado : Math.round(valorPago / TARIFA_MEDIA_KWH);
  // Média Brasil: ~115 kWh gerados por kWp/mês
  const potenciaKwp = Math.max(1.5, Number((kwh / 115).toFixed(1)));
  const economiaMensal = Math.round(valorPago * 0.90);
  return { kwh, potenciaKwp, economiaMensal };
}

// =====================================================
// ENVIO DO FORMULÁRIO PARA GOOGLE APPS SCRIPT
// =====================================================
const form = document.getElementById('solarForm');
const submitBtn = document.getElementById('submitBtn');
const feedback = document.getElementById('formFeedback');
const instantEstimate = document.getElementById('instantEstimate');
const estimateText = document.getElementById('estimateText');
const estimateWhatsappBtn = document.getElementById('estimateWhatsappBtn');

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Bloqueio honeypot anti-spam
    const honeypot = document.getElementById('website');
    if (honeypot && honeypot.value.trim() !== '') {
      return;
    }

    const lgpd = document.getElementById('lgpd').checked;
    if (!lgpd) {
      feedback.style.color = '#f87171';
      feedback.textContent = 'Você precisa concordar com a Política de Privacidade (LGPD) para enviar.';
      return;
    }

    const valorPago = Number(document.getElementById('valorPago').value) || 0;
    const consumoInformado = Number(document.getElementById('consumo').value) || 0;
    const { kwh, potenciaKwp, economiaMensal } = calcularEstimativa(valorPago, consumoInformado);

    const payload = {
      nome: document.getElementById('nome').value.trim(),
      email: document.getElementById('email').value.trim(),
      telefone: document.getElementById('telefone').value.trim(),
      endereco: document.getElementById('endereco').value.trim(),
      valorPago: valorPago,
      consumo: consumoInformado > 0 ? consumoInformado : kwh,
      tipoImovel: document.getElementById('tipoImovel').value,
      tipoTelhado: document.getElementById('tipoTelhado').value,
      lgpd: lgpd ? 'Sim' : 'Não',
      utm_source: document.getElementById('utm_source').value,
      utm_campaign: document.getElementById('utm_campaign').value
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando e calculando...';
    feedback.style.color = '#94a3b8';
    feedback.textContent = 'Registrando sua solicitação...';

    try {
      await fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      feedback.style.color = '#10b981';
      feedback.textContent = 'Dados enviados com sucesso! Em breve enviaremos a análise completa do seu telhado.';

      // Exibe estimativa instantânea na tela
      if (instantEstimate && estimateText && estimateWhatsappBtn) {
        estimateText.innerHTML =
          `Para uma conta de <strong>R$ ${valorPago.toFixed(0)}/mês</strong> (~${kwh} kWh), ` +
          `estimamos um sistema de aproximadamente <strong>${potenciaKwp} kWp</strong> com economia de até ` +
          `<strong>R$ ${economiaMensal}/mês</strong>.`;

        const msgWhats = encodeURIComponent(
          `Olá! Acabei de preencher o site.\n` +
          `Nome: ${payload.nome}\n` +
          `Conta média: R$ ${valorPago}\n` +
          `Imóvel: ${payload.tipoImovel} (${payload.tipoTelhado})\n` +
          `Quero receber a análise do meu telhado via satélite!`
        );
        estimateWhatsappBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${msgWhats}`;
        instantEstimate.style.display = 'block';
      }

      form.reset();
    } catch (err) {
      feedback.style.color = '#f87171';
      feedback.textContent = 'Não foi possível enviar agora. Tente novamente ou chame no WhatsApp.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Calcular economia e solicitar cotação';
    }
  });
}
