import type { ManualModule } from '../types';

export const LINUX_MANUAL_MODULES: ManualModule[] = [
  // =========================================================================
  // GUIA PRÁTICO DE LINUX (MÓDULOS 01 A 11)
  // =========================================================================
  {
    id: 'linux-01',
    number: '01',
    category: 'linux-mint',
    title: 'Comandos Básicos Essenciais do Terminal',
    subtitle: 'Os comandos que todo usuário Linux usa diariamente para navegar e gerenciar arquivos',
    keywords: 'pwd ls cd mkdir touch cp mv rm cat less head tail chmod chown sudo clear history seta',
    sections: [
      {
        id: 'l01-pwd',
        badge: 'Navegação',
        title: 'pwd — Mostra o caminho completo da pasta atual',
        summary: 'Sigla para "Print Working Directory". Útil quando você navega por várias subpastas no terminal e quer saber exatamente em qual diretório se encontra.',
        codeBlocks: [{ label: 'Exemplo prático', code: 'pwd\n# Saída exemplo: /home/usuario/Documentos' }],
        keywords: 'pwd caminho pasta atual working directory',
      },
      {
        id: 'l01-ls',
        badge: 'Navegação',
        title: 'ls — Lista os arquivos e pastas do diretório atual',
        summary: 'Mostra tudo que existe dentro da pasta atual. Usar as flags -la exibe também arquivos ocultos (que começam com ponto), tamanhos e permissões.',
        codeBlocks: [{ label: 'Listagem detalhada com ocultos', code: 'ls -la' }],
        keywords: 'ls -la listar arquivos pastas ocultos',
      },
      {
        id: 'l01-cd',
        badge: 'Navegação',
        title: 'cd — Entra ou sai de pastas (Change Directory)',
        summary: 'Use "cd NomeDaPasta" para entrar, "cd .." para voltar uma pasta acima e "cd ~" para voltar direto para sua pasta pessoal.',
        codeBlocks: [{ label: 'Ir para Downloads', code: 'cd ~/Downloads' }],
        keywords: 'cd entrar sair pasta downloads',
      },
      {
        id: 'l01-mkdir',
        badge: 'Arquivos',
        title: 'mkdir — Cria uma nova pasta (Make Directory)',
        summary: 'Cria diretórios novos. Se quiser criar uma pasta e subpastas dentro dela de uma só vez, adicione o parâmetro -p.',
        codeBlocks: [{ label: 'Criar árvore de pastas', code: 'mkdir -p Projetos/Linux/Backups' }],
        keywords: 'mkdir -p criar pasta diretorio',
      },
      {
        id: 'l01-touch',
        badge: 'Arquivos',
        title: 'touch — Cria um arquivo vazio rapidamente',
        summary: 'Cria um novo arquivo em branco instantaneamente ou atualiza a data de modificação caso o arquivo já exista.',
        codeBlocks: [{ label: 'Criar arquivo de texto', code: 'touch anotacoes.txt' }],
        keywords: 'touch criar arquivo vazio',
      },
      {
        id: 'l01-cp',
        badge: 'Arquivos',
        title: 'cp — Copia arquivos ou pastas de um lugar para outro',
        summary: 'Copia arquivos mantendo o original intacto. Para copiar pastas inteiras com arquivos dentro, é obrigatório adicionar -r (recursivo).',
        codeBlocks: [{ label: 'Copiar pasta recursivamente', code: 'cp -r pasta_origem/ pasta_destino/' }],
        keywords: 'cp -r copiar arquivo pasta',
      },
      {
        id: 'l01-mv',
        badge: 'Arquivos',
        title: 'mv — Move ou renomeia arquivos e pastas',
        summary: 'No Linux, mover e renomear usam o mesmo comando. Se o destino for outra pasta, ele move; se for o mesmo local com outro nome, ele renomeia.',
        codeBlocks: [{ label: 'Renomear arquivo', code: 'mv arquivo_antigo.txt arquivo_novo.txt' }],
        keywords: 'mv mover renomear arquivo',
      },
      {
        id: 'l01-rm',
        badge: 'Arquivos',
        title: 'rm — Apaga arquivos ou pastas permanentemente',
        summary: 'Arquivos apagados com rm não vão para a lixeira. Para apagar pastas cheias, usa-se -rf (recursivo e forçado). Sempre confira o caminho antes de apertar Enter.',
        codeBlocks: [{ label: 'Apagar arquivo', code: 'rm arquivo_indesejado.txt' }],
        warning: 'Atenção: rm remove permanentemente sem enviar para a lixeira.',
        keywords: 'rm -rf apagar deletar remover arquivo',
      },
      {
        id: 'l01-cat',
        badge: 'Leitura',
        title: 'cat / less / head / tail — Visualização de arquivos',
        summary: 'cat imprime todo o texto na tela; less abre com rolagem página por página (tecla Q para sair); head/tail mostram as primeiras ou últimas linhas.',
        codeBlocks: [
          { label: 'Exibir arquivo curto', code: 'cat /etc/os-release' },
          { label: 'Ler arquivo grande paginado', code: 'less /var/log/syslog' },
          { label: 'Últimas 20 linhas do log', code: 'tail -n 20 /var/log/syslog' },
        ],
        keywords: 'cat less head tail leitura log',
      },
      {
        id: 'l01-perm',
        badge: 'Permissões',
        title: 'chmod / chown / sudo — Permissões e privilégios',
        summary: 'chmod +x torna scripts executáveis; chown devolve propriedade ao usuário; sudo executa comandos como administrador (root).',
        codeBlocks: [
          { label: 'Tornar script executável', code: 'chmod +x meu_script.sh' },
          { label: 'Restaurar dono da pasta', code: 'sudo chown -R $USER:$USER pasta_travada/' },
          { label: 'Executar como administrador', code: 'sudo apt update' },
        ],
        keywords: 'chmod chown sudo permissoes root script',
      },
      {
        id: 'l01-hist',
        badge: 'Produtividade',
        title: 'clear / history — Limpeza e histórico do terminal',
        summary: 'clear organiza a janela (atalho Ctrl + L). Aperte Seta ↑ ou use history para recuperar comandos anteriores.',
        codeBlocks: [
          { label: 'Limpar tela', code: 'clear' },
          { label: 'Ver últimos 15 comandos', code: 'history | tail -n 15' },
        ],
        keywords: 'clear history seta ctrl l terminal',
      },
    ],
  },
  {
    id: 'linux-02',
    number: '02',
    category: 'linux-mint',
    title: 'Atualização do Sistema e Instalação de Programas',
    subtitle: 'Como manter o Ubuntu/Debian atualizado e instalar aplicativos via APT, .deb, Snap e Flatpak',
    keywords: 'apt update upgrade install remove autoremove dpkg deb snap flatpak',
    sections: [
      {
        id: 'l02-update',
        badge: 'Conceito',
        title: 'Diferença entre apt update e apt upgrade',
        paragraphs: ['No Ubuntu e Debian, atualizar o sistema acontece sempre em duas etapas:'],
        bullets: [
          'sudo apt update: apenas consulta a lista de novidades nos servidores (repositórios). Não instala nada.',
          'sudo apt upgrade: baixa e instala efetivamente as atualizações encontradas.',
        ],
        codeBlocks: [{ label: 'Atualização completa recomendada', code: 'sudo apt update && sudo apt upgrade -y' }],
        info: 'O && executa o upgrade somente se o update der certo. O -y confirma automaticamente.',
        keywords: 'apt update upgrade diferenca atualizar',
      },
      {
        id: 'l02-apt',
        badge: 'APT',
        title: 'Instalar, Desinstalar e Limpar Sobras de Programas',
        codeBlocks: [
          { label: 'Instalar via repositório oficial', code: 'sudo apt install nome-do-programa' },
          { label: 'Desinstalar programa', code: 'sudo apt remove nome-do-programa' },
          { label: 'Limpar dependências órfãs', code: 'sudo apt autoremove -y' },
        ],
        keywords: 'apt install remove autoremove',
      },
      {
        id: 'l02-deb',
        badge: '.DEB',
        title: 'Instalar Programas Baixados da Internet (.deb)',
        paragraphs: ['Instaladores baixados de sites oficiais (Chrome, VS Code, Steam) vêm no formato .deb.'],
        codeBlocks: [
          { label: 'Método clássico com correção de dependências', code: 'sudo dpkg -i arquivo.deb && sudo apt install -f' },
          { label: 'Método moderno com APT local', code: 'sudo apt install ./arquivo.deb' },
        ],
        keywords: 'dpkg deb instalar chrome vscode',
      },
      {
        id: 'l02-snap',
        badge: 'Universais',
        title: 'Snap e Flatpak',
        paragraphs: ['Formatos universais que empacotam dependências isoladas sem conflitar com bibliotecas do sistema.'],
        codeBlocks: [
          { label: 'Snap (nativo no Ubuntu)', code: 'sudo snap install spotify' },
          { label: 'Flatpak (Flathub)', code: 'flatpak install flathub com.obsproject.Studio' },
        ],
        keywords: 'snap flatpak flathub',
      },
    ],
  },
  {
    id: 'linux-03',
    number: '03',
    category: 'linux-mint',
    title: 'Tutoriais Práticos desta Sessão (Passo a Passo)',
    subtitle: 'Backup seguro com rsync, parada de serviços travados e criação de pendrive bootável',
    keywords: 'rsync systemctl input-remapper pkill gnome-disks pendrive bootavel',
    sections: [
      {
        id: 'l03-rsync',
        badge: 'Tutorial A',
        title: 'Transferência e Backup Seguro com rsync',
        paragraphs: ['O rsync compara origem e destino. Se a cópia for interrompida, basta rodar o mesmo comando novamente que ele continua exatamente de onde parou.'],
        codeBlocks: [{ label: 'Sintaxe com barra de progresso e retomada', code: 'rsync -avh --progress /caminho/origem/ /caminho/destino/' }],
        bullets: [
          '-a (Archive): copia subpastas recursivamente e preserva permissões, datas e links.',
          '-v (Verbose): exibe o nome de cada arquivo copiado.',
          '-h (Human-readable): exibe tamanhos legíveis em MB e GB.',
          '--progress: mostra porcentagem e velocidade em tempo real.',
        ],
        warning: 'Atenção à barra final / na origem: /origem/ copia o conteúdo de dentro da pasta. Sem a barra, copia a pasta inteira dentro do destino.',
        keywords: 'rsync backup transferencia retomada',
      },
      {
        id: 'l03-services',
        badge: 'Tutorial B',
        title: 'Gerenciamento de Serviços e Resolução de Problemas (input-remapper)',
        paragraphs: ['Quando um daemon ou mapeamento de teclado/mouse trava em segundo plano, pare o serviço imediatamente pelo systemd:'],
        codeBlocks: [
          { label: 'Desativar e encerrar serviço no systemd', code: 'sudo systemctl disable --now input-remapper' },
          { label: 'Forçar encerramento do processo pelo nome', code: 'pkill -f input-remapper' },
        ],
        info: 'Se o teclado/mouse continuar preso, encerre a sessão gráfica (Logout) e faça login novamente.',
        keywords: 'systemctl disable input-remapper pkill travado',
      },
      {
        id: 'l03-usb',
        badge: 'Tutorial C',
        title: 'Criando Pendrive Bootável Nativamente com Discos (GNOME Disks)',
        paragraphs: ['No Ubuntu/Mint você não precisa de Rufus ou Etcher. O utilitário nativo Discos grava imagens .img e .iso diretamente no pendrive.'],
        orderedSteps: [
          'Conecte o pendrive (mínimo 8 GB).',
          'Abra o aplicativo Discos (gnome-disks).',
          'Selecione o pendrive na barra lateral esquerda (confira o tamanho para não confundir com o SSD principal!).',
          'Clique no menu de três pontinhos (⋮) e selecione Restaurar Imagem de Disco...',
          'Escolha o arquivo .img ou .iso verificado e clique em Iniciar Restauração.',
        ],
        codeBlocks: [{ label: 'Abrir Discos pelo terminal', code: 'gnome-disks' }],
        keywords: 'pendrive bootavel gnome-disks tails iso img',
      },
    ],
  },
  {
    id: 'linux-04',
    number: '04',
    category: 'linux-mint',
    title: 'O Que Todo Iniciante Precisa Saber sobre o Linux',
    subtitle: 'Estrutura de pastas, segurança root, repositórios e atalhos de produtividade no terminal',
    keywords: 'estrutura diretorios raiz home etc dev media root usuario tab ctrl c ctrl shift v',
    sections: [
      {
        id: 'l04-dirs',
        badge: 'Pastas',
        title: 'Estrutura de Diretórios (/, /home, /etc, /dev)',
        bullets: [
          '/ (Raiz): topo de todo o sistema. Só o administrador (sudo) modifica arquivos aqui.',
          '/home/seu_usuario (~): sua pasta pessoal com Documentos, Downloads e Imagens.',
          '/etc: arquivos de configuração globais do sistema e dos programas.',
          '/dev e /media: /dev representa dispositivos físicos (HDs, pendrives sdb); /media é onde dispositivos removíveis são montados.',
        ],
        keywords: 'raiz home etc dev media estrutura pastas',
      },
      {
        id: 'l04-sec',
        badge: 'Segurança',
        title: 'Usuário Comum vs. root e Repositórios Oficiais',
        paragraphs: [
          'Por segurança, o uso diário ocorre como usuário comum. Quando precisa administrar o sistema, usa-se sudo para privilégios temporários.',
          'Repositórios são servidores auditados pelo Ubuntu/Debian para instalar programas com apt install sem risco de instaladores adulterados.',
        ],
        keywords: 'usuario comum root sudo repositorios',
      },
      {
        id: 'l04-keys',
        badge: 'Atalhos',
        title: 'Atalhos Essenciais: Tab, Ctrl+C, Ctrl+Shift+V e Senha Invisível',
        bullets: [
          'Tab: autocompleta comandos, pastas e nomes de arquivos automaticamente.',
          'Ctrl + C: no terminal, aborta imediatamente o comando em execução.',
          'Ctrl + Shift + V / Ctrl + Shift + C: cola e copia textos dentro do terminal.',
          'Senha invisível: ao digitar senha do sudo, nada aparece na tela por segurança; digite normalmente e pressione Enter.',
        ],
        keywords: 'tab ctrl c ctrl shift v senha invisivel',
      },
    ],
  },
  {
    id: 'linux-05',
    number: '05',
    category: 'linux-mint',
    title: 'Preparação e Instalação do Linux Mint',
    subtitle: 'Preparação da mídia, instalação em dual boot e preservação das partições existentes',
    keywords: 'linux mint 22.3 xfce sha256sum dd dual boot windows ntfs uefi efi ext4 grub',
    sections: [
      {
        id: 'l05-iso',
        badge: 'Download',
        title: 'Escolher e baixar a edição estável (Linux Mint 22.3 Xfce)',
        paragraphs: ['Para este computador, a edição planejada é Linux Mint 22.3 Xfce (64 bits) LTS. Evite versões beta para o sistema principal.'],
        bullets: [
          'Baixe a ISO de 64 bits na seção Xfce em linuxmint.com/download.php por um espelho oficial.',
          'Mint 22.3 é LTS com suporte até abril de 2029.',
        ],
        links: [{ label: 'Download Oficial Linux Mint', href: 'https://www.linuxmint.com/download.php' }],
        keywords: 'mint 22.3 xfce download lts',
      },
      {
        id: 'l05-sha',
        badge: 'Integridade',
        title: 'Verificar a integridade da ISO (SHA-256)',
        codeBlocks: [{ label: 'Calcular SHA-256', code: 'sha256sum linuxmint-22.3-xfce-64bit.iso' }],
        paragraphs: ['Compare todos os caracteres retornados com o SHA256 oficial da mesma ISO antes de gravar o pendrive.'],
        keywords: 'sha256sum verificar iso',
      },
      {
        id: 'l05-dd',
        badge: 'Pendrive',
        title: 'Criar o pendrive bootável pelo terminal (Kali/Linux)',
        codeBlocks: [
          { label: '1. Identificar o disco USB correto', code: 'lsblk -o NAME,SIZE,MODEL,TRAN,TYPE,MOUNTPOINTS' },
          { label: '2. Desmontar partição e gravar ISO (substitua sdX)', code: 'sudo umount /dev/sdX1\nsudo dd if="$HOME/Downloads/linuxmint-22.3-xfce-64bit.iso" of=/dev/sdX bs=4M status=progress oflag=sync' },
        ],
        warning: 'ATENÇÃO: /dev/sdX é apenas um marcador. Nunca copie sem substituir pelo dispositivo USB confirmado. dd apaga todo o disco de destino.',
        keywords: 'dd lsblk umount pendrive usb',
      },
      {
        id: 'l05-dualboot',
        badge: 'Dual Boot',
        title: 'Preparar o dual boot sem apagar os dados',
        bullets: [
          'Faça backup dos arquivos importantes antes de alterar partições.',
          'No Windows, desative a Inicialização Rápida e faça desligamento completo.',
          'Reduza a partição do Windows pelo Gerenciamento de Disco deixando ~100 GiB como espaço não alocado.',
          'Preserve a partição NTFS de dados (~177 GB): não excluir, não formatar e não redimensionar.',
        ],
        keywords: 'dual boot windows ntfs espaco nao alocado',
      },
      {
        id: 'l05-efi',
        badge: 'UEFI / GRUB',
        title: 'Instalar e configurar o carregador de inicialização',
        bullets: [
          'Inicialize no modo UEFI pelo menu de boot e teste vídeo, rede, teclado e touch na sessão Live.',
          'No particionamento manual, crie uma partição ext4 no espaço não alocado montada em /.',
          'Reutilize a partição EFI existente como /boot/efi sem formatá-la.',
          'Não formate a partição NTFS de dados nem a partição do Windows.',
          'Após concluir, teste tanto o Linux Mint quanto o Windows Boot Manager no menu GRUB.',
        ],
        keywords: 'efi boot grub uefi particionamento manual ext4',
      },
    ],
  },
  {
    id: 'linux-06',
    number: '06',
    category: 'linux-mint',
    title: 'Configuração Inicial do Linux Mint',
    subtitle: 'Ajustes iniciais, atualizações, drivers e configuração equilibrada para 8 GB de RAM',
    keywords: 'os-release uname full-upgrade abnt2 inxi drivers intel energia systemctl free swapon zram',
    sections: [
      {
        id: 'l06-init',
        badge: 'Atualização',
        title: 'Atualização inicial e identificação do sistema',
        codeBlocks: [{ label: 'Verificar sistema e atualizar pacotes', code: 'cat /etc/os-release\nuname -r\nsudo apt update\nsudo apt full-upgrade' }],
        keywords: 'os-release uname full-upgrade',
      },
      {
        id: 'l06-locale',
        badge: 'Sistema',
        title: 'Idioma, teclado ABNT2, fuso e drivers Intel/Mesa',
        bullets: [
          'Confirme Português (Brasil), layout ABNT2 e fuso horário local.',
          'A GPU Intel integrada usa drivers livres do kernel e Mesa; use o Gerenciador de Drivers apenas se indicar algo específico.',
        ],
        codeBlocks: [{ label: 'Inspecionar GPU e drivers em uso', code: 'inxi -Gxx\nlspci -k | grep -A3 -E \'VGA|Display|3D\'' }],
        keywords: 'abnt2 intel drivers inxi lspci',
      },
      {
        id: 'l06-ram',
        badge: 'Memória',
        title: 'Energia, serviços e verificação de RAM/Swap/ZRAM',
        codeBlocks: [
          { label: 'Checar serviços em execução', code: 'systemctl --type=service --state=running' },
          { label: 'Checar RAM, swap e ZRAM', code: 'free -h\nswapon --show\nzramctl' },
        ],
        paragraphs: ['Com 8 GB de RAM, o maior ganho vem do controle de abas e extensões nos navegadores antes de aplicar ajustes manuais de kernel.'],
        keywords: 'ram 8gb swap zram systemctl',
      },
    ],
  },
  {
    id: 'linux-07',
    number: '07',
    category: 'linux-mint',
    title: 'Armazenamento e Acesso aos Arquivos',
    subtitle: 'Montagem confiável da partição NTFS compartilhada entre Windows e Linux',
    keywords: 'lsblk blkid findmnt ntfs3 fstab uuid windows inicializacao rapida',
    sections: [
      {
        id: 'l07-id',
        badge: 'Discos',
        title: 'Identificar discos, partições e UUID',
        codeBlocks: [{ label: 'Listar sistemas de arquivos e UUIDs', code: 'lsblk -f\nsudo blkid\nfindmnt' }],
        keywords: 'lsblk blkid findmnt uuid',
      },
      {
        id: 'l07-mount',
        badge: 'Montagem',
        title: 'Montar partição NTFS e configurar /etc/fstab com segurança',
        codeBlocks: [
          { label: 'Teste manual de montagem NTFS', code: 'sudo mkdir -p /mnt/Arquivos\nsudo mount -t ntfs3 /dev/sdXN /mnt/Arquivos' },
          { label: 'Backup do fstab antes de editar', code: 'sudo cp /etc/fstab /etc/fstab.bak\nsudo nano /etc/fstab' },
        ],
        warning: 'Sempre desative a Inicialização Rápida e desligue o Windows completamente antes de montar volumes NTFS no Linux. Teste sempre com sudo mount -a antes de reiniciar.',
        keywords: 'ntfs3 fstab mount -a',
      },
    ],
  },
  {
    id: 'linux-08',
    number: '08',
    category: 'linux-mint',
    title: 'Navegadores e Perfis de Trabalho',
    subtitle: 'Três navegadores com sessões independentes, controle de abas e Picture-in-Picture',
    keywords: 'edge firefox brave chromium perfis ram pip sempre no topo',
    sections: [
      {
        id: 'l08-browsers',
        badge: 'Navegadores',
        title: 'Instalar por fontes oficiais e separar sessões de teste',
        bullets: [
          'Use um navegador principal (ex: Firefox), um segundo para sessões isoladas de autenticação (ex: Edge oficial) e um terceiro para compatibilidade (Brave/Chromium).',
          'Ative economia de memória/suspensão de abas inativas para preservar os 8 GB de RAM.',
          'Picture-in-Picture (PiP) destaca o vídeo; no Xfce use "Manter acima das outras" na barra de título para fixar sobre todas as janelas.',
        ],
        keywords: 'edge firefox brave perfis pip memoria',
      },
    ],
  },
  {
    id: 'linux-09',
    number: '09',
    category: 'linux-mint',
    title: 'Player de Vídeo e Multimídia',
    subtitle: 'Reprodução de vídeos locais, codecs, legendas e aceleração de hardware',
    keywords: 'vlc codecs mp4 mkv h264 h265 hevc vp9 av1 vainfo legendas srt',
    sections: [
      {
        id: 'l09-vlc',
        badge: 'Multimídia',
        title: 'Instalar VLC e diagnosticar aceleração de hardware (VA-API)',
        codeBlocks: [
          { label: 'Instalar VLC', code: 'sudo apt install vlc' },
          { label: 'Verificar suporte VA-API e GPU', code: 'vainfo\ninxi -Gxx' },
        ],
        bullets: [
          'H.264 possui ampla compatibilidade; H.265/HEVC, VP9 e AV1 dependem da geração da GPU.',
          'Nomeie o arquivo .srt igual ao vídeo para carregar legendas automaticamente no VLC.',
          'Menu Vídeo → Sempre visível (Always on top) mantém o player flutuando sobre outras janelas.',
        ],
        keywords: 'vlc vainfo legendas always on top',
      },
    ],
  },
  {
    id: 'linux-10',
    number: '10',
    category: 'linux-mint',
    title: 'Ambiente de Trabalho e Desenvolvimento Web',
    subtitle: 'Organização do ambiente para desenvolvimento web e ferramentas de IA online',
    keywords: 'projetos html css js git ia studio gemini chatgpt deepseek seguranca',
    sections: [
      {
        id: 'l10-dev',
        badge: 'Workspace',
        title: 'Estrutura de Projetos e Git',
        codeBlocks: [
          { label: 'Estrutura sugerida de pastas', code: 'Projetos/\n  projeto-a/\n    index.html\n    css/\n    js/\n    assets/\nDownloads/\nDocumentos/' },
          { label: 'Instalar e verificar Git', code: 'sudo apt install git\ngit --version' },
        ],
        bullets: [
          'Fixe Google AI Studio, Gemini, ChatGPT e DeepSeek em perfis organizados.',
          'Nunca execute scripts .sh desconhecidos com sudo e não suba chaves de API em repositórios públicos.',
        ],
        keywords: 'projetos git workspace seguranca',
      },
    ],
  },
  {
    id: 'linux-11',
    number: '11',
    category: 'linux-mint',
    title: 'Manutenção, Diagnóstico e Recuperação',
    subtitle: 'Rotinas de manutenção, saúde do SSD, limpeza, logs e recuperação do GRUB',
    keywords: 'smartctl smartmontools apt clean journalctl dmesg grub recuperacao',
    sections: [
      {
        id: 'l11-ssd',
        badge: 'Diagnóstico',
        title: 'Monitorar desempenho, limpar pacotes e verificar saúde do SSD',
        codeBlocks: [
          { label: 'Monitoramento básico', code: 'free -h\ntop\ndf -h\nlsblk' },
          { label: 'Instalar e consultar dados SMART do SSD', code: 'sudo apt install smartmontools\nsudo smartctl -a /dev/sdX' },
          { label: 'Limpeza segura de pacotes e cache', code: 'sudo apt autoremove\nsudo apt clean\njournalctl --disk-usage' },
          { label: 'Logs de erros da inicialização atual', code: 'journalctl -p 3 -b\ndmesg -T | tail -n 80' },
        ],
        warning: 'Se o menu do GRUB sumir, não formate partições. Inicialize por um Live USB, verifique lsblk -f e consulte o firmware UEFI antes de reparar o carregador.',
        keywords: 'smartctl smartmontools journalctl dmesg grub',
      },
    ],
  },

  // =========================================================================
  // UBUNTU CONTROL CENTER (ETAPAS 00 A 12)
  // =========================================================================
  {
    id: 'ucc-00',
    number: '00–03',
    category: 'ubuntu-control',
    title: 'Ubuntu 26.04.1 LTS — Pendrive, Instalação e Base',
    subtitle: 'Decisões estratégicas, criação do USB oficial, instalação no SSD 500 GB e atualização inicial',
    keywords: 'ubuntu 26.04.1 lts pendrive dd ssd 500gb full-upgrade build-essential smartmontools nvme-cli',
    sections: [
      {
        id: 'u00-decisoes',
        badge: 'Arquitetura',
        title: 'Decisões importantes antes de começar',
        bullets: [
          'Ubuntu 26.04.1 LTS: versão estável recomendada (~5,9 GB a ISO Desktop AMD64).',
          'Proton VPN ≠ Tor: Proton VPN protege o tráfego convencional; Tor Browser usa a rede Tor (mais lenta).',
          'exFAT ≠ Samba: exFAT permite leitura direta USB no Windows/Linux; Samba compartilha na rede para o Mac.',
        ],
        keywords: 'ubuntu 26.04.1 lts proton vpn tor exfat samba',
      },
      {
        id: 'u01-usb',
        badge: 'Etapa 01',
        title: 'Download oficial, Checksum e Gravação do Pendrive',
        codeBlocks: [
          { label: 'Baixar ISO e SHA256SUMS oficiais', code: 'sudo apt update && sudo apt install -y wget curl\nmkdir -p ~/Downloads/ubuntu-install && cd ~/Downloads/ubuntu-install\nwget https://releases.ubuntu.com/26.04/ubuntu-26.04.1-desktop-amd64.iso\nwget https://releases.ubuntu.com/26.04/SHA256SUMS\ngrep \'ubuntu-26.04.1-desktop-amd64.iso\' SHA256SUMS | sha256sum --check' },
          { label: 'Identificar e gravar pendrive (substitua sdX)', code: 'lsblk -o NAME,SIZE,MODEL,TRAN,TYPE,FSTYPE,MOUNTPOINTS\nsudo umount /dev/sdX* 2>/dev/null\nsudo dd if="$HOME/Downloads/ubuntu-install/ubuntu-26.04.1-desktop-amd64.iso" of=/dev/sdX bs=4M status=progress conv=fsync\nsync\nsudo eject /dev/sdX' },
        ],
        warning: 'Não selecione o SSD externo de 2 TB durante a instalação do sistema; instale somente no SSD interno de 500 GB.',
        keywords: 'wget iso sha256sums dd pendrive ubuntu',
      },
      {
        id: 'u03-update',
        badge: 'Etapa 03',
        title: 'Primeira atualização e ferramentas essenciais pós-instalação',
        codeBlocks: [
          { label: 'Pacotes essenciais e reboot', code: 'sudo apt update\nsudo apt full-upgrade -y\nsudo apt install -y build-essential curl wget git ca-certificates gnupg \\\n  software-properties-common ubuntu-drivers-common \\\n  smartmontools nvme-cli usbutils pciutils \\\n  unzip p7zip-full rar unrar\nsudo apt autoremove --purge -y\nsudo reboot' },
          { label: 'Verificação pós-reboot', code: 'lsb_release -a && uname -r && free -h\nlsblk -o NAME,SIZE,MODEL,ROTA,TRAN,MOUNTPOINTS\nsudo ubuntu-drivers devices' },
        ],
        keywords: 'full-upgrade build-essential smartmontools nvme-cli',
      },
    ],
  },
  {
    id: 'ucc-04',
    number: '04–08',
    category: 'ubuntu-control',
    title: 'VPN, Navegadores, Mídia, Privacidade & Ubuntu Pro',
    subtitle: 'Proton VPN, Brave, Tor Browser, VLC + Codecs + FFmpeg, Firewall UFW e Ubuntu Pro',
    keywords: 'protonvpn brave tor browser vlc ffmpeg ufw firewall ubuntu pro',
    sections: [
      {
        id: 'u04-vpn',
        badge: 'Etapa 04',
        title: 'Proton VPN (Repositório Oficial + CLI)',
        codeBlocks: [
          { label: 'Instalar Proton VPN Desktop', code: 'cd ~/Downloads\nwget https://repo.protonvpn.com/debian/dists/stable/main/binary-all/protonvpn-stable-release_1.0.10_all.deb\necho "c8a9fffb4ebdd63db08ce7f11c9b0ac394064ae6a210feb9ab63f7d8d060a7 protonvpn-stable-release_1.0.10_all.deb" | sha256sum --check -\nsudo dpkg -i ./protonvpn-stable-release_1.0.10_all.deb\nsudo apt update && sudo apt install -y proton-vpn-gnome-desktop' },
          { label: 'Comandos CLI e verificação de IP', code: 'protonvpn signin SEU_USUARIO\nprotonvpn connect\ncurl https://ipinfo.io/ip' },
        ],
        keywords: 'protonvpn deb sha256 connect ipinfo',
      },
      {
        id: 'u05-browsers',
        badge: 'Etapa 05',
        title: 'Instalar Brave e Tor Browser',
        codeBlocks: [
          { label: 'Brave Stable (repositório oficial)', code: 'sudo apt install -y curl\nsudo curl -fsSLo /usr/share/keyrings/brave-browser-archive-keyring.gpg \\\n  https://brave-browser-apt-release.s3.brave.com/brave-browser-archive-keyring.gpg\nsudo curl -fsSLo /etc/apt/sources.list.d/brave-browser-release.sources \\\n  https://brave-browser-apt-release.s3.brave.com/brave-browser.sources\nsudo apt update && sudo apt install -y brave-browser' },
          { label: 'Tor Browser Launcher', code: 'sudo add-apt-repository universe\nsudo apt update\nsudo apt install -y torbrowser-launcher\ntorbrowser-launcher' },
        ],
        warning: 'Não combine Tor + VPN sem necessidade específica; isso pode prejudicar a conexão e não garante anonimato extra.',
        keywords: 'brave-browser torbrowser-launcher',
      },
      {
        id: 'u06-media',
        badge: 'Etapa 06–08',
        title: 'Codecs/VLC/FFmpeg, Firewall UFW e Ubuntu Pro',
        codeBlocks: [
          { label: 'VLC + FFmpeg + Codecs Multiverse', code: 'sudo add-apt-repository -y multiverse && sudo apt update\nsudo apt install -y vlc ffmpeg ubuntu-restricted-extras \\\n  gstreamer1.0-libav gstreamer1.0-plugins-bad \\\n  gstreamer1.0-plugins-ugly gstreamer1.0-plugins-good gstreamer1.0-plugins-base' },
          { label: 'Firewall UFW (liberar Samba apenas na LAN)', code: 'sudo apt install -y ufw\nsudo ufw default deny incoming\nsudo ufw default allow outgoing\nsudo ufw enable\nsudo ufw allow from 192.168.1.0/24 to any app Samba\nsudo ufw status verbose' },
          { label: 'Ubuntu Pro gratuito (até 5 máquinas pessoais)', code: 'pro status\nsudo pro attach\npro status --all' },
        ],
        keywords: 'vlc ffmpeg restricted-extras ufw samba pro attach',
      },
    ],
  },
  {
    id: 'ucc-09',
    number: '09–12',
    category: 'ubuntu-control',
    title: 'SSD Externo 2 TB, Samba (Mac/Windows) & Diagnóstico',
    subtitle: 'Particionamento GPT (exFAT + ext4), fstab com UUID, servidor SMB e saúde SMART',
    keywords: 'ssd 2tb parted gpt exfat ext4 mkfs fstab samba smbpasswd smb.conf testparm smartctl',
    sections: [
      {
        id: 'u09-ssd',
        badge: 'Etapa 09',
        title: 'Particionar SSD externo de 2 TB (exFAT + ext4)',
        table: {
          headers: ['Partição', 'Tamanho aprox.', 'Formato', 'Uso'],
          rows: [
            ['DADOS_COMPARTILHADOS', '1 TB', 'exFAT', 'Windows + Linux direto; Mac via SMB'],
            ['DADOS_LINUX', '1 TB', 'ext4', 'Linux direto; compartilhável via Samba'],
          ],
        },
        codeBlocks: [
          { label: '1. Identificar e desmontar SSD (substitua /dev/sdX)', code: 'lsblk -o NAME,SIZE,MODEL,SERIAL,TRAN,TYPE,FSTYPE,MOUNTPOINTS\nsudo umount /dev/sdX?* 2>/dev/null' },
          { label: '2. Criar GPT + duas partições + formatar', code: 'sudo parted /dev/sdX --script mklabel gpt\nsudo parted /dev/sdX --script mkpart primary exfat 1MiB 50%\nsudo parted /dev/sdX --script mkpart primary ext4 50% 100%\nsudo partprobe /dev/sdX\nsudo apt install -y exfatprogs\nsudo mkfs.exfat -n DADOS_COMPARTILHADOS /dev/sdX1\nsudo mkfs.ext4 -L DADOS_LINUX /dev/sdX2' },
          { label: '3. Montar, testar e obter UUIDs', code: 'sudo mkdir -p /mnt/dados-compartilhados /mnt/dados-linux\nsudo mount /dev/sdX1 /mnt/dados-compartilhados\nsudo mount /dev/sdX2 /mnt/dados-linux\nsudo blkid /dev/sdX1 /dev/sdX2' },
          { label: '4. Modelo para /etc/fstab (troque pelos UUIDs reais)', code: 'UUID=UUID_DA_PARTICAO_EXFAT /mnt/dados-compartilhados exfat defaults,nofail,uid=1000,gid=1000,umask=0022 0 0\nUUID=UUID_DA_PARTICAO_EXT4 /mnt/dados-linux ext4 defaults,nofail 0 2' },
        ],
        warning: 'ETAPA DESTRUTIVA: desconecte outros discos externos e confirme /dev/sdX com lsblk antes de executar parted ou mkfs.',
        keywords: 'parted gpt mkfs.exfat mkfs.ext4 fstab nofail',
      },
      {
        id: 'u10-samba',
        badge: 'Etapa 10–12',
        title: 'Samba para Mac/Windows, Testes Finais e Saúde SMART',
        codeBlocks: [
          { label: 'Instalar Samba e definir senha', code: 'sudo apt install -y samba\nsudo smbpasswd -a "$USER"\nsudo systemctl enable --now smbd' },
          { label: 'Bloco para /etc/samba/smb.conf (substitua SEU_USUARIO)', code: '[Arquivos]\n   path = /mnt/dados-compartilhados\n   browseable = yes\n   read only = no\n   guest ok = no\n   valid users = SEU_USUARIO\n   force user = SEU_USUARIO\n   create mask = 0664\n   directory mask = 0775' },
          { label: 'Validar Samba, ver IP e testar SMART', code: 'testparm && sudo systemctl restart smbd && hostname -I\nsudo smartctl -a /dev/sdX\nsudo smartctl -a -d sat /dev/sdX' },
        ],
        bullets: [
          'Mac (Finder → Conectar ao servidor): smb://IP_DO_UBUNTU/Arquivos',
          'Windows (Explorador de Arquivos): \\\\IP_DO_UBUNTU\\Arquivos',
        ],
        keywords: 'samba smb.conf smbpasswd testparm mac finder smartctl',
      },
    ],
  },

  // =========================================================================
  // DEPLOY FTP & PERMISSÕES PHP 8+ (VALUEHOST / DIRECTADMIN)
  // =========================================================================
  {
    id: 'ftp-01',
    number: 'FTP',
    category: 'deploy-ftp',
    title: 'Deploy FTP, DirectAdmin (/domains/) & Permissões PHP 8+',
    subtitle: 'Checklist completo de publicação em hospedagem compartilhada Apache/Nginx e segurança de diretórios',
    keywords: 'ftp valuehost directadmin domains public_html chmod 755 644 htaccess php 8 permissoes json',
    sections: [
      {
        id: 'f01-estrutura',
        badge: 'DirectAdmin',
        title: 'Estrutura de pastas em hospedagem compartilhada (/domains/)',
        paragraphs: [
          'Em servidores DirectAdmin / ValueHost, cada domínio hospedado na conta fica organizado dentro da árvore /domains/<nome-do-dominio>/public_html/.',
          'O script gerador do Hub Central lê ../domains/ a partir da pasta pública do domínio principal, identifica cada subpasta com public_html/, lê o <title> da index e detecta painéis em /admin ou /portal.',
        ],
        codeBlocks: [
          {
            label: 'Árvore padrão ValueHost / DirectAdmin',
            code: '/home/usuario/\n└── domains/\n    ├── dudgeeksp.com.br/public_html/index.php\n    ├── cliente-alpha.com.br/public_html/\n    │   ├── index.html\n    │   └── admin/index.php\n    └── hub.dugeeksp.com.br/public_html/\n        ├── hub-scanner.php\n        └── .htaccess',
          },
        ],
        keywords: 'domains public_html directadmin valuehost estrutura',
      },
      {
        id: 'f02-chmod',
        badge: 'Permissões',
        title: 'Permissões corretas via FTP (CHMOD 755 / 644)',
        bullets: [
          'Pastas (/domains, /public_html, /admin, /data): CHMOD 755 (leitura/execução pública, escrita apenas proprietário).',
          'Arquivos PHP, HTML, CSS, JS e imagens: CHMOD 644 (nunca use 777 em produção!).',
          'Pasta de gravação JSON (/data): CHMOD 755 (ou 750 se PHP rodar via PHP-FPM/suPHP com mesmo usuário FTP).',
        ],
        warning: 'Nunca aplique CHMOD 777 em scripts PHP ou pastas public_html em hospedagem compartilhada — servidores Apache com suPHP bloqueiam execução com erro 500 por segurança.',
        keywords: 'chmod 755 644 777 ftp permissoes',
      },
      {
        id: 'f03-htaccess',
        badge: 'Proteção',
        title: 'Protegendo arquivos JSON e configurando cabeçalhos no .htaccess',
        paragraphs: ['Sempre bloqueie acesso HTTP direto aos arquivos internos de dados (.json) e habilite fallback limpo para rotas SPA:'],
        codeBlocks: [
          {
            label: '.htaccess recomendado para produção PHP 8+',
            code: '<FilesMatch "\\.(json|env|bak|log)$">\n  Require all denied\n</FilesMatch>\n\nOptions -Indexes\nRewriteEngine On',
          },
        ],
        keywords: 'htaccess json seguranca apache',
      },
    ],
  },

  // =========================================================================
  // GUIAS DE WINDOWS (ATALHOS, WSL & AMBIENTE LOCAL)
  // =========================================================================
  {
    id: 'windows-01',
    number: 'W1',
    category: 'windows',
    title: 'Guias de Windows: Atalhos, WSL & Ambiente Local',
    subtitle: 'Produtividade no Windows 11, WSL 2 com Ubuntu e preparação de ambiente Node/PHP',
    keywords: 'windows wsl terminal powershell atalhos winget vscode ambiente local',
    sections: [
      {
        id: 'w01-wsl',
        badge: 'WSL 2',
        title: 'Instalando e atualizando o WSL 2 + Ubuntu no Windows',
        summary: 'Use o Subsistema do Windows para Linux para rodar ferramentas Linux nativas lado a lado com o VS Code no Windows.',
        codeBlocks: [
          {
            label: 'PowerShell como Administrador',
            code: 'wsl --install -d Ubuntu\nwsl --update\nwsl --list --verbose',
          },
        ],
        keywords: 'wsl ubuntu powershell instalar atualizar',
      },
      {
        id: 'w01-atalhos',
        badge: 'Atalhos',
        title: 'Atalhos essenciais de produtividade e gerenciamento',
        bullets: [
          'Win + V: Histórico da área de transferência (muito útil para copiar múltiplos secrets e configs).',
          'Win + Shift + S: Captura rápida de tela com recorte instantâneo.',
          'Ctrl + Shift + Esc: Abre o Gerenciador de Tarefas diretamente.',
          'Win + . (ponto): Abre o seletor rápido de emojis e símbolos.',
        ],
        keywords: 'atalhos windows win+v captura produtividade',
      },
      {
        id: 'w01-winget',
        badge: 'Winget',
        title: 'Instalando pacotes essenciais via Winget em um comando',
        codeBlocks: [
          {
            label: 'Terminal Windows / PowerShell',
            code: 'winget install Git.Git\nwinget install OpenJS.NodeJS.LTS\nwinget install Microsoft.VisualStudioCode',
          },
        ],
        keywords: 'winget git nodejs vscode instalar',
      },
    ],
  },

  // =========================================================================
  // GUIAS DE DESIGN & UI/UX (PALETAS, TOKENS CSS & MOBILE-FIRST)
  // =========================================================================
  {
    id: 'design-01',
    number: 'D1',
    category: 'design-ux',
    title: 'Guias de Design & UI/UX: Paletas, Tokens CSS & Mobile-First',
    subtitle: 'Padrões visuais DuGeekSP para interfaces táteis de alto contraste sob luz solar',
    keywords: 'design ui ux paleta cores tokens css mobile first contraste botoes tipografia',
    sections: [
      {
        id: 'd01-tokens',
        badge: 'Tokens CSS',
        title: 'Paleta clara luminosa e geometria tátil padrão Hub',
        bullets: [
          'Canvas base: #f3f6fb | Superfícies puras: #ffffff | Blocos internos: #eef2f8 | Bordas: #dde5f0.',
          'Ações principais: Azul #1d4ed8 | Confirmação: Esmeralda #059669 | Destaque: Âmbar #b45309 | Alerta: #dc2626.',
          'Alvo de toque mínimo: 44px a 48px de altura em botões, inputs e seletores mobile-first.',
        ],
        codeBlocks: [
          {
            label: 'Variáveis base CSS DuGeekSP',
            code: ':root {\n  --bg-canvas: #f3f6fb;\n  --bg-surface: #ffffff;\n  --brand-blue: #1d4ed8;\n  --meet-green: #059669;\n  --radius-md: 16px;\n}',
          },
        ],
        keywords: 'tokens css cores contraste radius',
      },
      {
        id: 'd01-mobile',
        badge: 'Mobile-First',
        title: 'Regras de ergonomia em telas pequenas e grades de 2 colunas',
        bullets: [
          'Organize botões e cartões compactos em grade de 2 colunas adaptável para caber sem rolagem longa.',
          'Evite textos truncados que escondam ações críticas — prefira títulos curtos e altura flexível.',
          'Use feedback tátil imediato (.tactile:active { transform: scale(0.975); }) para resposta clara ao toque.',
        ],
        keywords: 'mobile first 2 colunas grade botoes toque',
      },
    ],
  },

  // =========================================================================
  // GUIAS DE DESENVOLVIMENTO & IA (PROMPTS, FIREBASE & GITHUB ACTIONS)
  // =========================================================================
  {
    id: 'devia-01',
    number: 'IA',
    category: 'dev-ia',
    title: 'Guias de Desenvolvimento & IA: Prompts, Firebase & GitHub Actions',
    subtitle: 'Boas práticas para engenharia assistida por IA, deploy automático via FTP e Firestore',
    keywords: 'ia prompts gemini aistudio firebase firestore github actions ftp deploy secrets',
    sections: [
      {
        id: 'ia01-github-ftp',
        badge: 'CI/CD',
        title: 'Workflow GitHub Actions para Deploy automático via FTP',
        summary: 'Configure os Secrets FTP_SERVER, FTP_USERNAME, FTP_PASSWORD e FTP_SERVER_DIR no repositório GitHub (salvos no cofre do projeto).',
        codeBlocks: [
          {
            label: '.github/workflows/deploy-ftp.yml',
            code: 'name: Deploy FTP Producao\non:\n  push:\n    branches: [ main ]\njobs:\n  web-deploy:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: SamKirkland/FTP-Deploy-Action@v4.3.5\n        with:\n          server: ${{ secrets.FTP_SERVER }}\n          username: ${{ secrets.FTP_USERNAME }}\n          password: ${{ secrets.FTP_PASSWORD }}\n          server-dir: ${{ secrets.FTP_SERVER_DIR }}',
          },
        ],
        keywords: 'github actions ftp deploy secrets workflow',
      },
      {
        id: 'ia01-firebase',
        badge: 'Firestore',
        title: 'Separação da camada DataService para migração limpa para Firestore',
        bullets: [
          'Mantenha toda leitura e gravação isolada em src/services/dataService.ts e src/services/authService.ts.',
          'Guarde o objeto firebaseConfig na sanfona dedicada de cada projeto dentro do Hub para consulta rápida.',
          'Nunca exponha chaves privadas de servidor ou senhas FTP em código-fonte público de frontend.',
        ],
        keywords: 'firebase firestore dataservice seguranca config',
      },
    ],
  },
];
