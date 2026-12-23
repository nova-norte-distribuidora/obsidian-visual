# Passo a passo para a IA que vai instalar

Você vai aplicar um visual do Obsidian numa pasta de notas que já existe. O `instalar.mjs` faz o trabalho; você escolhe a pasta certa, simula, instala e orienta os cliques finais. Fale em português simples com a pessoa e não peça que ela use o terminal.

## Limites

- O instalador só escreve em `.obsidian`, guarda uma cópia do que havia lá e cria as pastas-base que faltarem. **Não mova, renomeie nem edite notas.**
- **Não procure "Synapse" na loja de plugins do Obsidian.** Os plugins com esse nome lá são outros. O certo já vem neste pacote.
- Não aceite atualização de plugins em nome da pessoa.
- Se algo for bloqueado neste computador, pare e explique. Não contorne.

## Passos

1. **Pasta.** Pergunte qual é a pasta de notas, sugerindo a que ela já usa com você (por exemplo, `Cerebro` dentro de Documentos). Se ela já disse, não pergunte de novo.
2. **Obsidian.** Confira se está instalado (no Windows, em geral `%LOCALAPPDATA%\Programs\Obsidian\Obsidian.exe` ou `%LOCALAPPDATA%\Obsidian\Obsidian.exe`). Se não estiver, peça que ela baixe em https://obsidian.md/download e instale. Peça para **fechar o Obsidian** antes de seguir.
3. **Baixar** para uma pasta temporária, fora da pasta de notas:
   `git clone --depth 1 https://github.com/nova-norte-distribuidora/obsidian-visual.git`
   Sem Git: baixe https://github.com/nova-norte-distribuidora/obsidian-visual/archive/refs/heads/main.zip e descompacte.
4. **Simular** e conferir a lista (precisa do Node 18 ou mais novo):
   `node instalar.mjs --cofre="CAMINHO DA PASTA" --simular`
5. **Instalar:** o mesmo comando sem `--simular`. Tem de terminar com `INSTALADO`.
   Acrescente `--sem-pastas` se a pessoa não quiser as pastas `0-Caixa-de-Entrada`, `1-Projetos`, `2-Areas`, `3-Recursos` e `4-Arquivo`.
6. **Cliques da pessoa:**
   - Abrir o Obsidian → "Abrir pasta como cofre" → escolher a pasta.
   - No aviso "Você confia no autor deste cofre?", clicar em **"Confiar no autor e habilitar plugins"**.
   - Se o aviso não aparecer (a pasta já era usada no Obsidian): Configurações → Plugins não oficiais → desligar o Modo restrito e ligar "New 3D Graph" e "Synapse".
7. **Conferir com ela:** fundo escuro, e o ícone de cérebro na barra da esquerda abre o gráfico Synapse.

## Se der problema

- `PAROU: o Obsidian está aberto`: feche o programa e rode de novo.
- `PAROU: não consegui ler ...`: um ajuste antigo está quebrado. Nada foi mudado; mostre o arquivo à pessoa antes de mexer.
- Gráfico quase vazio: é esperado no começo. Ele cresce com as notas e com os links `[[assim]]` entre elas.
- Pasta em rede ou servidor: o Obsidian pode demorar para mostrar arquivo criado por outro computador.
- Pasta nova sem cor no gráfico: rode o instalador de novo. O gráfico comum ganha a cor; os ajustes já feitos no 3D e no Synapse ficam como estão.

## Desfazer

Com o Obsidian fechado: `node instalar.mjs --cofre="CAMINHO DA PASTA" --desfazer`. Volta a configuração de antes e guarda a atual ao lado. As pastas-base criadas ficam.
