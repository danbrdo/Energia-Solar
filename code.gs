function doPost(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const data = JSON.parse(e.postData.contents);

    // 1. Geocodifica o endereço, consulta a Solar API e gera o link de satélite
    const dadosTelhado = analisarTelhadoSolarAPI(data.endereco);

    // 2. Gera o pré-projeto e a mensagem com o Gemini usando os dados reais do telhado
    const analiseGemini = gerarPreProjetoComGemini(data, dadosTelhado);

    // 3. Salva tudo na planilha (com link clicável do satélite na coluna J)
    sheet.appendRow([
      new Date(),
      data.nome || '',
      data.email || '',
      data.telefone || '',
      data.endereco || '',
      data.consumoKwh || '',
      data.valorPago || '',
      data.lgpdAceite || '',
      dadosTelhado.resumo,
      dadosTelhado.linkSatelite || 'Indisponível',
      analiseGemini
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function analisarTelhadoSolarAPI(endereco) {
  const mapsKey = PropertiesService.getScriptProperties().getProperty('GOOGLE_MAPS_API_KEY');
  if (!mapsKey) {
    return {
      disponivel: false,
      linkSatelite: '',
      resumo: 'GOOGLE_MAPS_API_KEY não configurada. Análise feita apenas por estimativa de consumo.'
    };
  }

  // Passo A: Converter endereço em Latitude e Longitude (Geocoding API)
  const geoUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(endereco)}&key=${mapsKey}`;
  const geoRes = UrlFetchApp.fetch(geoUrl, { muteHttpExceptions: true });
  const geoData = JSON.parse(geoRes.getContentText());

  if (!geoData.results || geoData.results.length === 0) {
    return {
      disponivel: false,
      linkSatelite: '',
      resumo: 'Endereço não localizado no Google Maps.'
    };
  }

  const location = geoData.results[0].geometry.location;
  const lat = location.lat;
  const lng = location.lng;

  // Gera o link direto do Google Maps em visão de satélite com zoom máximo no telhado
  const linkSatelite = `https://www.google.com/maps/@${lat},${lng},20z/data=!3m1!1e3`;

  // Passo B: Consultar a Google Solar API (buildingInsights)
  const solarUrl = `https://solar.googleapis.com/v1/buildingInsights:findClosest?location.latitude=${lat}&location.longitude=${lng}&requiredQuality=MEDIUM&key=${mapsKey}`;
  const solarRes = UrlFetchApp.fetch(solarUrl, { muteHttpExceptions: true });

  if (solarRes.getResponseCode() !== 200) {
    return {
      disponivel: false,
      lat,
      lng,
      linkSatelite,
      resumo: `Coordenadas (${lat.toFixed(5)}, ${lng.toFixed(5)}) encontradas, mas sem cobertura 3D na Solar API para este imóvel. Usando estimativa padrão para o Hemisfério Sul (orientação Norte recomendada).`
    };
  }

  const solarData = JSON.parse(solarRes.getContentText());
  const potential = solarData.solarPotential || {};

  // Identifica a água do telhado (segmento) com maior incidência solar (azimute em graus)
  let melhorFace = 'Não identificada';
  if (potential.roofSegmentStats && potential.roofSegmentStats.length > 0) {
    const melhorSegmento = potential.roofSegmentStats.reduce((melhor, atual) => {
      const sunAtual = atual.stats?.sunshineQuantiles?.[5] || 0;
      const sunMelhor = melhor.stats?.sunshineQuantiles?.[5] || 0;
      return sunAtual > sunMelhor ? atual : melhor;
    });
    const azimute = melhorSegmento.azimuthDegrees;
    const inclinacao = melhorSegmento.pitchDegrees;
    melhorFace = `${converterAzimuteParaDirecao(azimute)} (${Math.round(azimute)}°) | Inclinação: ${Math.round(inclinacao)}°`;
  }

  const maxPanels = potential.maxArrayPanelsCount || 'N/A';
  const maxArea = potential.maxArrayAreaMeters2 ? potential.maxArrayAreaMeters2.toFixed(1) : 'N/A';
  const maxSunshineHours = potential.maxSunshineHoursPerYear ? Math.round(potential.maxSunshineHoursPerYear) : 'N/A';

  return {
    disponivel: true,
    lat,
    lng,
    linkSatelite,
    melhorFace,
    maxPanels,
    maxArea,
    maxSunshineHours,
    resumo: `Coords: ${lat.toFixed(5)}, ${lng.toFixed(5)} | Área útil: ${maxArea} m² | Máx. placas (API): ${maxPanels} | Sol/ano: ${maxSunshineHours} h | Melhor face do telhado: ${melhorFace}`
  };
}

function converterAzimuteParaDirecao(azimute) {
  if (azimute >= 337.5 || azimute < 22.5) return 'Norte';
  if (azimute < 67.5) return 'Nordeste';
  if (azimute < 112.5) return 'Leste';
  if (azimute < 157.5) return 'Sudeste';
  if (azimute < 202.5) return 'Sul';
  if (azimute < 247.5) return 'Sudoeste';
  if (azimute < 292.5) return 'Oeste';
  return 'Noroeste';
}

function gerarPreProjetoComGemini(data, dadosTelhado) {
  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    return 'Erro: GEMINI_API_KEY não configurada nas Propriedades do Script.';
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const prompt = `
Você é um especialista em dimensionamento de energia solar fotovoltaica no Brasil.
Com base nos dados abaixo, gere um pré-projeto comercial resumido e direto:

- Consumo médio mensal: ${data.consumoKwh} kWh
- Valor médio da conta: R$ ${data.valorPago}
- Análise do telhado via satélite (Google Solar API): ${dadosTelhado.resumo}

Retorne em português, de forma clara e objetiva:
1. Potência estimada do sistema (kWp) e quantidade aproximada de placas (módulos de 550W).
2. Comentário sobre a orientação/posição do sol e área útil do telhado (se os dados da Solar API estiverem disponíveis, use-os; caso contrário, lembre que no Brasil a face Norte costuma ter maior incidência solar).
3. Investimento estimado médio no Brasil (em R$).
4. Economia mensal estimada e tempo aproximado de retorno (payback).
5. Um rascunho curto de mensagem amigável para enviar ao cliente no WhatsApp apresentando essa estimativa preliminar (sempre ressaltando que é uma estimativa sujeita a vistoria técnica).
`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }]
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(url, options);
  const result = JSON.parse(response.getContentText());

  if (result.candidates && result.candidates[0]?.content?.parts?.[0]?.text) {
    return result.candidates[0].content.parts[0].text;
  }

  return 'Não foi possível gerar a análise: ' + response.getContentText();
}