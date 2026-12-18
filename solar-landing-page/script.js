// Lógica do Carrossel (máx. 3 imagens)
const slides = document.querySelectorAll('.carousel-slide');
const dots = document.querySelectorAll('.dot');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');

let currentIndex = 0;

function showSlide(index) {
  slides.forEach((slide, i) => {
    slide.classList.toggle('active', i === index);
  });
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === index);
  });
  currentIndex = index;
}

function nextSlide() {
  const next = (currentIndex + 1) % slides.length;
  showSlide(next);
}

function prevSlide() {
  const prev = (currentIndex - 1 + slides.length) % slides.length;
  showSlide(prev);
}

nextBtn.addEventListener('click', nextSlide);
prevBtn.addEventListener('click', prevSlide);

dots.forEach(dot => {
  dot.addEventListener('click', () => {
    const index = Number(dot.dataset.index);
    showSlide(index);
  });
});

// Troca automática a cada 5 segundos
setInterval(nextSlide, 5000);

// Máscara automática para Telefone / WhatsApp
const telefoneInput = document.getElementById('telefone');

telefoneInput.addEventListener('input', (event) => {
  let valor = event.target.value.replace(/\D/g, ''); // Remove tudo que não for número
  valor = valor.substring(0, 11); // Limita a 11 dígitos (DDD + 9 dígitos)

  if (valor.length > 10) {
    // Celular / WhatsApp: (00) 00000-0000
    valor = valor.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
  } else if (valor.length > 6) {
    // Fixo ou digitando: (00) 0000-0000
    valor = valor.replace(/^(\d{2})(\d{4})(\d{0,4})$/, '($1) $2-$3');
  } else if (valor.length > 2) {
    valor = valor.replace(/^(\d{2})(\d{0,5})$/, '($1) $2');
  } else if (valor.length > 0) {
    valor = valor.replace(/^(\d{0,2})$/, '($1');
  }

  event.target.value = valor;
});

// URL do Web App gerado no Google Apps Script
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwBf8g6MxZy-s1FpUaltnwLnI8X3klrHSvinKHyORJiA8lrZPimNHUfN_IvbmiyXkoR/exec';

// Envio do Formulário
const quoteForm = document.getElementById('quoteForm');
const formFeedback = document.getElementById('formFeedback');
const submitBtn = quoteForm.querySelector('.btn-submit');

quoteForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const dados = {
    nome: document.getElementById('nome').value.trim(),
    email: document.getElementById('email').value.trim(),
    telefone: telefoneInput.value.trim(),
    endereco: document.getElementById('endereco').value.trim(),
    consumoKwh: document.getElementById('consumo').value,
    valorPago: document.getElementById('valorPago').value,
    lgpdAceite: document.getElementById('lgpdConsent').checked ? 'Sim' : 'Não'
  };

  submitBtn.disabled = true;
  submitBtn.textContent = 'Enviando...';
  formFeedback.style.color = '#475569';
  formFeedback.textContent = 'Salvando seus dados e iniciando análise solar...';

  try {
    await fetch(SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dados)
    });

    formFeedback.style.color = '#15803d';
    formFeedback.textContent = `Obrigado, ${dados.nome}! Recebemos seus dados e em breve enviaremos seu pré-projeto solar.`;
    quoteForm.reset();

  } catch (error) {
    console.error('Erro ao enviar formulário:', error);
    formFeedback.style.color = '#b91c1c';
    formFeedback.textContent = 'Ops! Não foi possível enviar agora. Tente novamente em instantes.';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Enviar dados e receber cotação';
  }
});