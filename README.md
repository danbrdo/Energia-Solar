# Cotação de Energia Solar (Landing Page Estática)

Página estática de primeiro contato para captação e qualificação de leads interessados em instalação de painéis solares, hospedada no **GitHub Pages**, com análise de telhado via satélite (**Google Maps Geocoding + Solar API**), geração automática de pré-projeto com **Gemini**, armazenamento no **Google Sheets**, botão flutuante de **WhatsApp** e adequação à **LGPD (Lei nº 13.709/2018)**.

## 📁 Estrutura de Arquivos

```text
/Energia-Solar
├── index.html          # Página principal (Hero, métricas, como funciona, formulário, FAQ e WhatsApp)
├── privacidade.html    # Política de Privacidade (LGPD, Maps/Solar API e Gemini)
├── style.css           # Estilização futurista (Dark Tech / Clean Future) e responsiva
├── script.js           # Carrossel, máscara de telefone, UTMs, estimativa instantânea e envio via fetch
├── Code.gs             # Backend serverless (Google Apps Script — não sobe para o GitHub)
├── .gitignore          # Ignora o Code.gs no versionamento local
└── README.md           # Documentação do projeto
