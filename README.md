# Cotação de Energia Solar (Landing Page Estática)

Página estática de primeiro contato para captação de clientes interessados em instalação de painéis solares, pronta para hospedagem gratuita no **GitHub Pages**, com análise de telhado via satélite (**Google Maps Geocoding + Solar API**), geração automática de pré-projeto com **Gemini**, armazenamento no **Google Sheets**, botão flutuante de **WhatsApp** e adequação à **LGPD (Lei nº 13.709/2018)**.

## 📁 Estrutura de Arquivos

```text
/solar-landing-page
├── index.html          # Página principal (benefícios, carrossel de 3 imagens, formulário e WhatsApp)
├── privacidade.html    # Política de Privacidade (LGPD, Maps/Solar API e Gemini)
├── style.css           # Estilização responsiva e componentes
├── script.js           # Carrossel, máscara de telefone e envio de dados via fetch
├── Code.gs             # Backend serverless (Google Apps Script)
└── README.md           # Documentação do projeto
