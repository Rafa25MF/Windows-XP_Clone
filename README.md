<div align="center">

# Windows XP Clone

**Uma experiência web nostálgica e funcional inspirada na interface clássica do Windows XP.**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![CI](https://img.shields.io/badge/CI-validado-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)](./.github/workflows/ci.yml)

</div>

## Sobre o projeto

O **Windows XP Clone** recria no navegador a entrada, a área de trabalho, o menu
Iniciar, a barra de tarefas e o comportamento de janelas de um computador da era
Windows XP. Além do conteúdo educacional sobre sistemas operacionais, o projeto
possui aplicativos que realmente podem ser usados.

É um projeto de estudo e portfólio. Não é um sistema operacional e não possui
vínculo, patrocínio ou aprovação da Microsoft.

## Funcionalidades

- Abertura em vídeo MP4 local com reprodução automática silenciosa e botão manual de reprodução quando o navegador bloqueá-la;
- ativação opcional do áudio, botão para pular e mensagem clara caso o vídeo não carregue;
- tela de login responsiva;
- área de trabalho responsiva, seleção de atalhos, menu Iniciar e ícones arrastáveis com encaixe invisível em grade;
- janelas arrastáveis, minimizáveis e fecháveis;
- ícones de história centralizados na barra, com fundo azul-claro translúcido enquanto a janela correspondente está aberta;
- relógio atualizado em tempo real;
- janelas completas sobre Windows, Linux, Android, macOS e iOS, preservando as imagens e informações originais;
- Bloco de Notas com rascunho em `localStorage`, novo documento e “Salvar como” em `.txt`, `.md`, `.html`, `.css`, `.js` ou `.pdf`;
- Calculadora com operações básicas, sem `eval()`;
- Paint com mouse, toque, borracha, desfazer, escolha de cor/espessura e exportação PNG ou JPEG;
- destino de salvamento selecionável: computador atual ou Área de Trabalho fictícia do XP;
- Explorador “Meus Arquivos”: arraste arquivos para dentro da pasta, abra imagens/PDFs, edite anotações e envie arquivos criados à Lixeira;
- menu de contexto pelo botão direito para abrir e renomear ícones; somente arquivos criados pelo visitante podem ser excluídos;
- fluxo de logoff e desligamento: animação, tela preta e botão de ligar que retorna à abertura;
- navegação por teclado e validação automática de referências locais.

## Fluxo

```mermaid
flowchart TD
    A[index.html: vídeo] --> B[Tela de login]
    B --> C[desktop.html]
    C --> D[Menu Iniciar]
    C --> E[Janelas educacionais]
    C --> F[Bloco de Notas]
    C --> G[Calculadora]
    C --> H[Paint]
    C --> J[Arquivos virtuais e Lixeira]
    D --> I[Logoff]
    D --> K[Desligar]
    K --> L[Tela de energia]
    L --> A
    I --> A
```

## Tecnologias

| Tecnologia | Uso |
|---|---|
| HTML5 | Estrutura, vídeo, canvas e controles acessíveis |
| CSS3 | Interface, responsividade, janelas e barra de tarefas |
| JavaScript | Aplicativos, arraste, relógio e estados da interface |
| Canvas API | Ferramentas de desenho e exportação do Paint |
| LocalStorage | Persistência do rascunho, arquivos virtuais e posições dos ícones |
| GitHub Actions | Verificação contínua de sintaxe e links |

O projeto usa JavaScript puro e não depende de jQuery, bibliotecas ou instalação
de pacotes para funcionar.

## Executando localmente

```bash
git clone https://github.com/Rafa25MF/Windows-XP-Clone.git
cd Windows-XP-Clone
python -m http.server 5500
```

Acesse `http://localhost:5500`. O arquivo `index.html` inicia a apresentação e
leva à área de trabalho. Abrir os arquivos pelo protocolo `file://` pode limitar
recursos do navegador; por isso, use um servidor local.

Para executar a mesma verificação usada no CI:

```bash
node scripts/validate-project.mjs
```

## Estrutura

```text
Windows-XP-Clone/
├── .github/workflows/ci.yml
├── assets/
│   ├── css/
│   │   ├── style.css          # Área de trabalho e aplicativos
│   │   └── style2.css         # Abertura, login e logoff
│   ├── js/
│   │   ├── script.js          # Desktop, janelas e aplicativos
│   │   ├── script2.js         # Reprodução segura do vídeo de entrada
│   │   └── shutdown.js        # Desligamento e tela de energia
│   └── video/xp-intro.mp4
├── scripts/validate-project.mjs
├── index.html                 # Entrada pública: vídeo e login
├── entrar.html                # Atalho antigo redirecionado para a abertura
├── desktop.html               # Área de trabalho funcional
├── logoff.html
├── shutdown.html              # Animação de desligamento e botão de ligar
├── THIRD_PARTY_NOTICES.md
└── README.md
```

## Decisões técnicas

O vídeo começa com `muted`, `autoplay` e `playsinline`, combinação aceita pelas
políticas modernas de reprodução automática. O visitante pode ativar o áudio por
uma ação explícita ou iniciar manualmente a abertura caso ela seja bloqueada.
Eventos de término, erro e o botão de pular garantem que a tela de login sempre
fique acessível.

As janelas e o desenho usam Pointer Events, funcionando com mouse, caneta e toque.
Ao salvar, escolha entre **Computador atual** e **Windows XP fictício**. No primeiro,
navegadores Chromium servidos por `localhost` ou HTTPS exibem o seletor nativo: escolha
a **Área de Trabalho**, informe o nome e confirme. Em navegadores sem esse recurso, o
arquivo é baixado com o nome escolhido. No segundo destino, o arquivo fica salvo apenas
no navegador, aparece na área de trabalho fictícia e pode ser arrastado para a Lixeira.

## Publicação

O projeto está pronto para GitHub Pages: em **Settings → Pages**, publique a
branch `main` pela pasta `/ (root)`. O `index.html` é a entrada correta.

## Conteúdo de terceiros

As marcas e imagens externas pertencem aos respectivos titulares. Consulte
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) antes de redistribuir ou usar
o projeto comercialmente. A substituição por imagens próprias pode ser feita
posteriormente sem alterar a lógica dos aplicativos.

## Roadmap

- [ ] Substituir imagens externas por ativos próprios e locais;
- [ ] adicionar testes automatizados de interação no navegador;
- [ ] criar explorador de arquivos demonstrativo;
- [ ] oferecer temas e papéis de parede selecionáveis;
- [ ] adicionar sons opcionais de sistema com licença compatível.

## Contribuição e segurança

Leia [CONTRIBUTING.md](./CONTRIBUTING.md) antes de enviar mudanças. Relatos de
segurança devem seguir [SECURITY.md](./SECURITY.md). Não há credenciais, tokens,
telemetria ou backend no projeto.

## Licença

Código disponibilizado para portfólio e estudo, com todos os direitos reservados.
Consulte [LICENSE](./LICENSE). Marcas e ativos de terceiros não são abrangidos por
essa autorização.

## Autor

Desenvolvido por **Rafael** — [@Rafa25MF](https://github.com/Rafa25MF).
