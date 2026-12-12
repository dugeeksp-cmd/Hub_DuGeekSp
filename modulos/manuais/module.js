const CATEGORY_FILTERS = [
  { id: 'all', label: 'Todos (17)' },
  { id: 'linux-mint', label: 'Linux Mint (11)' },
  { id: 'ubuntu-control', label: 'Ubuntu 26.04.1 (3)' },
  { id: 'deploy-ftp', label: 'Deploy FTP & PHP 8+' },
  { id: 'windows', label: 'Windows & WSL' },
  { id: 'design-ux', label: 'Design & UI/UX' },
  { id: 'dev-ia', label: 'Dev & IA' },
];

const BUILTIN_MANUALS = [
  {
    id: 'linux-01',
    number: '01',
    category: 'linux-mint',
    title: 'Comandos Básicos Essenciais do Terminal',
    subtitle: 'Os comandos que todo usuário Linux usa diariamente para navegar e gerenciar arquivos',
    keywords: 'pwd ls cd mkdir touch cp mv rm cat less head tail chmod chown sudo clear history',
    sections: [
      { id: 'l01-pwd', badge: 'Navegação', title: 'pwd — Mostra o caminho completo da pasta atual', summary: 'Sigla para "Print Working Directory". Útil quando você navega por várias subpastas no terminal.', codeBlocks: [{ label: 'Exemplo prático', code: 'pwd\n# Saída exemplo: /home/usuario/Documentos' }] },
      { id: 'l01-ls', badge: 'Navegação', title: 'ls — Lista os arquivos e pastas do diretório atual', summary: 'Usar -la exibe também arquivos ocultos, tamanhos e permissões.', codeBlocks: [{ label: 'Listagem detalhada com ocultos', code: 'ls -la' }] },
      { id: 'l01-cd', badge: 'Navegação', title: 'cd — Entra ou sai de pastas', summary: 'Use "cd Nome", "cd .." para subir e "cd ~" para pasta pessoal.', codeBlocks: [{ label: 'Ir para Downloads', code: 'cd ~/Downloads' }] },
      { id: 'l01-mkdir', badge: 'Arquivos', title: 'mkdir — Cria uma nova pasta', summary: 'Adicione -p para criar pasta e subpastas de uma vez.', codeBlocks: [{ label: 'Criar árvore de pastas', code: 'mkdir -p Projetos/Linux/Backups' }] },
      { id: 'l01-cp', badge: 'Arquivos', title: 'cp / mv / rm — Copiar, mover e remover', summary: 'cp -r copia pastas; mv move ou renomeia; rm -rf remove permanentemente.', codeBlocks: [{ label: 'Copiar pasta recursivamente', code: 'cp -r pasta_origem/ pasta_destino/' }, { label: 'Renomear arquivo', code: 'mv antigo.txt novo.txt' }], warning: 'Atenção: rm remove permanentemente sem enviar para a lixeira.' },
      { id: 'l01-perm', badge: 'Permissões', title: 'chmod / chown / sudo — Permissões e privilégios', codeBlocks: [{ label: 'Tornar script executável', code: 'chmod +x meu_script.sh' }, { label: 'Restaurar dono da pasta', code: 'sudo chown -R $USER:$USER pasta_travada/' }] },
    ],
  },
  {
    id: 'linux-02',
    number: '02',
    category: 'linux-mint',
    title: 'Atualização do Sistema e Instalação de Programas',
    subtitle: 'APT, .deb, Snap e Flatpak no Ubuntu e Debian',
    keywords: 'apt update upgrade install remove autoremove dpkg deb snap flatpak',
    sections: [
      { id: 'l02-update', badge: 'Conceito', title: 'Diferença entre apt update e apt upgrade', bullets: ['sudo apt update: consulta novidades nos repositórios.', 'sudo apt upgrade: baixa e instala as atualizações.'], codeBlocks: [{ label: 'Atualização completa recomendada', code: 'sudo apt update && sudo apt upgrade -y' }] },
      { id: 'l02-deb', badge: '.DEB', title: 'Instalar arquivos .deb e limpar sobras', codeBlocks: [{ label: 'APT local', code: 'sudo apt install ./arquivo.deb' }, { label: 'Limpar dependências órfãs', code: 'sudo apt autoremove -y' }] },
      { id: 'l02-snap', badge: 'Universais', title: 'Snap e Flatpak', codeBlocks: [{ label: 'Snap', code: 'sudo snap install spotify' }, { label: 'Flatpak (Flathub)', code: 'flatpak install flathub com.obsproject.Studio' }] },
    ],
  },
  {
    id: 'linux-03',
    number: '03',
    category: 'linux-mint',
    title: 'Tutoriais Práticos (rsync, serviços, pendrive)',
    subtitle: 'Backup seguro com rsync, parada de serviços travados e pendrive bootável',
    keywords: 'rsync systemctl input-remapper pkill gnome-disks pendrive',
    sections: [
      { id: 'l03-rsync', badge: 'Tutorial A', title: 'Transferência e Backup Seguro com rsync', summary: 'Retoma exatamente de onde parou mantendo permissões e datas.', codeBlocks: [{ label: 'Sintaxe com barra de progresso', code: 'rsync -avh --progress /caminho/origem/ /caminho/destino/' }], warning: 'Atenção à barra final / na origem: /origem/ copia apenas o conteúdo interno.' },
      { id: 'l03-services', badge: 'Tutorial B', title: 'Parar serviços travados no systemd', codeBlocks: [{ label: 'Desativar e encerrar serviço', code: 'sudo systemctl disable --now input-remapper\npkill -f input-remapper' }] },
      { id: 'l03-usb', badge: 'Tutorial C', title: 'Pendrive Bootável com GNOME Disks', orderedSteps: ['Conecte o pendrive (mínimo 8 GB).', 'Abra gnome-disks.', 'Selecione o pendrive à esquerda (confira o tamanho!).', 'Menu (⋮) → Restaurar Imagem de Disco... (.img ou .iso).'], codeBlocks: [{ label: 'Abrir Discos pelo terminal', code: 'gnome-disks' }] },
    ],
  },
  {
    id: 'linux-04',
    number: '04',
    category: 'linux-mint',
    title: 'O Que Todo Iniciante Precisa Saber sobre Linux',
    subtitle: 'Estrutura de pastas, segurança root e atalhos no terminal',
    keywords: 'raiz home etc dev media root usuario tab ctrl c ctrl shift v',
    sections: [
      { id: 'l04-dirs', badge: 'Pastas', title: 'Estrutura de Diretórios', bullets: ['/ (Raiz): topo do sistema.', '/home/usuario (~): arquivos pessoais.', '/etc: configurações globais.', '/dev e /media: dispositivos físicos e montagens removíveis.'] },
      { id: 'l04-keys', badge: 'Atalhos', title: 'Atalhos Essenciais no Terminal', bullets: ['Tab: autocompleta comandos e caminhos.', 'Ctrl + C: aborta comando em execução.', 'Ctrl + Shift + V / C: cola e copia no terminal.', 'Senha sudo: não mostra caracteres por segurança.'] },
    ],
  },
  {
    id: 'linux-05',
    number: '05',
    category: 'linux-mint',
    title: 'Preparação e Instalação do Linux Mint',
    subtitle: 'ISO estável, SHA-256, pendrive e Dual Boot UEFI seguro',
    keywords: 'linux mint 22.3 xfce sha256sum dd dual boot windows ntfs uefi efi ext4 grub',
    sections: [
      { id: 'l05-iso', badge: 'Download', title: 'Linux Mint 22.3 Xfce (64 bits LTS)', bullets: ['Baixe na seção Xfce em linuxmint.com/download.php (suporte até abril/2029).'] },
      { id: 'l05-sha', badge: 'Integridade', title: 'Verificar SHA-256 e gravar USB com dd', codeBlocks: [{ label: 'Checksum e gravação (substitua sdX)', code: 'sha256sum linuxmint-22.3-xfce-64bit.iso\nlsblk -o NAME,SIZE,MODEL,TRAN,TYPE,MOUNTPOINTS\nsudo umount /dev/sdX1\nsudo dd if="$HOME/Downloads/linuxmint-22.3-xfce-64bit.iso" of=/dev/sdX bs=4M status=progress oflag=sync' }], warning: 'Nunca copie sem substituir /dev/sdX pelo dispositivo USB correto.' },
      { id: 'l05-efi', badge: 'UEFI / GRUB', title: 'Particionamento Dual Boot preservando NTFS', bullets: ['Desative Inicialização Rápida no Windows.', 'Crie partição ext4 montada em / no espaço livre.', 'Reutilize a partição EFI existente como /boot/efi sem formatar.'] },
    ],
  },
  {
    id: 'linux-06',
    number: '06',
    category: 'linux-mint',
    title: 'Configuração Inicial do Linux Mint',
    subtitle: 'Atualizações, ABNT2, drivers Intel e monitoramento de 8 GB RAM/ZRAM',
    keywords: 'os-release uname full-upgrade abnt2 inxi drivers intel free swapon zram',
    sections: [
      { id: 'l06-init', badge: 'Sistema', title: 'Identificação, GPU e Memória', codeBlocks: [{ label: 'Diagnóstico pós-instalação', code: 'cat /etc/os-release && uname -r\nsudo apt update && sudo apt full-upgrade\ninxi -Gxx\nfree -h && swapon --show && zramctl' }] },
    ],
  },
  {
    id: 'linux-07',
    number: '07',
    category: 'linux-mint',
    title: 'Armazenamento e Acesso aos Arquivos (NTFS)',
    subtitle: 'Montagem compartilhada entre Windows e Linux via fstab e UUID',
    keywords: 'lsblk blkid findmnt ntfs3 fstab uuid windows',
    sections: [
      { id: 'l07-mount', badge: 'Discos', title: 'UUID e Montagem segura NTFS', codeBlocks: [{ label: 'Inspecionar UUIDs e montar NTFS', code: 'lsblk -f && sudo blkid\nsudo mkdir -p /mnt/Arquivos\nsudo mount -t ntfs3 /dev/sdXN /mnt/Arquivos' }], warning: 'Sempre desative Inicialização Rápida no Windows e teste sudo mount -a antes de reiniciar.' },
    ],
  },
  {
    id: 'linux-08',
    number: '08',
    category: 'linux-mint',
    title: 'Navegadores e Perfis de Trabalho',
    subtitle: 'Sessões independentes em Firefox, Edge e Brave + economia de RAM',
    keywords: 'edge firefox brave chromium perfis ram pip',
    sections: [
      { id: 'l08-browsers', badge: 'Navegadores', title: 'Separação de ambientes', bullets: ['Firefox principal, Edge para contas corporativas/MS, Brave para privacidade.', 'Ative suspensão de abas inativas para economizar memória.', 'No Xfce use "Manter acima das outras" para janelas PiP.'] },
    ],
  },
  {
    id: 'linux-09',
    number: '09',
    category: 'linux-mint',
    title: 'Player de Vídeo e Multimídia (VLC & VA-API)',
    subtitle: 'Codecs, legendas .srt e aceleração de hardware',
    keywords: 'vlc codecs mp4 mkv h264 h265 hevc vp9 av1 vainfo srt',
    sections: [
      { id: 'l09-vlc', badge: 'Multimídia', title: 'Instalar VLC e testar VA-API', codeBlocks: [{ label: 'VLC e diagnósticos', code: 'sudo apt install vlc\nvainfo\ninxi -Gxx' }], bullets: ['Nomeie o arquivo .srt igual ao vídeo para carregar legendas automaticamente.'] },
    ],
  },
  {
    id: 'linux-10',
    number: '10',
    category: 'linux-mint',
    title: 'Ambiente de Trabalho e Desenvolvimento Web',
    subtitle: 'Organização de pastas, Git e segurança para ferramentas de IA',
    keywords: 'projetos html css js git ia studio gemini chatgpt',
    sections: [
      { id: 'l10-dev', badge: 'Workspace', title: 'Git e estrutura de projetos', codeBlocks: [{ label: 'Instalar Git', code: 'sudo apt install git\ngit --version' }], bullets: ['Nunca execute scripts .sh desconhecidos com sudo e não suba chaves privadas em repositórios públicos.'] },
    ],
  },
  {
    id: 'linux-11',
    number: '11',
    category: 'linux-mint',
    title: 'Manutenção, Diagnóstico e Saúde do SSD',
    subtitle: 'SMART, limpeza APT, journalctl e recuperação GRUB',
    keywords: 'smartctl smartmontools apt clean journalctl dmesg grub',
    sections: [
      { id: 'l11-ssd', badge: 'Diagnóstico', title: 'Rotina de saúde e logs', codeBlocks: [{ label: 'SMART, limpeza e logs', code: 'sudo apt install smartmontools\nsudo smartctl -a /dev/sdX\nsudo apt autoremove && sudo apt clean\njournalctl -p 3 -b' }] },
    ],
  },
  {
    id: 'ucc-00',
    number: '00–03',
    category: 'ubuntu-control',
    title: 'Ubuntu 26.04.1 LTS — Pendrive, Instalação e Base',
    subtitle: 'Download oficial, verificação SHA256SUMS, gravação USB e ferramentas essenciais',
    keywords: 'ubuntu 26.04.1 lts pendrive dd ssd 500gb full-upgrade build-essential smartmontools nvme-cli',
    sections: [
      { id: 'u01-usb', badge: 'Etapa 01', title: 'Download oficial, Checksum e Gravação do Pendrive', codeBlocks: [{ label: 'Baixar ISO e validar SHA256', code: 'mkdir -p ~/Downloads/ubuntu-install && cd ~/Downloads/ubuntu-install\nwget https://releases.ubuntu.com/26.04/ubuntu-26.04.1-desktop-amd64.iso\nwget https://releases.ubuntu.com/26.04/SHA256SUMS\ngrep \'ubuntu-26.04.1-desktop-amd64.iso\' SHA256SUMS | sha256sum --check' }], warning: 'Instale o sistema somente no SSD interno de 500 GB (nunca no SSD externo de 2 TB).' },
      { id: 'u03-update', badge: 'Etapa 03', title: 'Pós-instalação essencial', codeBlocks: [{ label: 'Pacotes base', code: 'sudo apt update && sudo apt full-upgrade -y\nsudo apt install -y build-essential curl wget git smartmontools nvme-cli unzip p7zip-full' }] },
    ],
  },
  {
    id: 'ucc-04',
    number: '04–08',
    category: 'ubuntu-control',
    title: 'VPN, Navegadores, Codecs, UFW & Ubuntu Pro',
    subtitle: 'Proton VPN, Brave, Tor Browser, VLC/FFmpeg, Firewall UFW e Ubuntu Pro',
    keywords: 'protonvpn brave tor browser vlc ffmpeg ufw firewall ubuntu pro',
    sections: [
      { id: 'u04-vpn', badge: 'Etapa 04', title: 'Proton VPN + Brave + UFW + Ubuntu Pro', codeBlocks: [{ label: 'Brave oficial', code: 'sudo curl -fsSLo /usr/share/keyrings/brave-browser-archive-keyring.gpg https://brave-browser-apt-release.s3.brave.com/brave-browser-archive-keyring.gpg\nsudo curl -fsSLo /etc/apt/sources.list.d/brave-browser-release.sources https://brave-browser-apt-release.s3.brave.com/brave-browser.sources\nsudo apt update && sudo apt install -y brave-browser' }, { label: 'Firewall UFW + Ubuntu Pro', code: 'sudo ufw default deny incoming && sudo ufw default allow outgoing && sudo ufw enable\nsudo ufw allow from 192.168.1.0/24 to any app Samba\nsudo pro attach' }] },
    ],
  },
  {
    id: 'ucc-09',
    number: '09–12',
    category: 'ubuntu-control',
    title: 'SSD Externo 2 TB, Samba (Mac/Windows) & SMART',
    subtitle: 'Particionamento GPT (exFAT + ext4), fstab UUID e servidor SMB na LAN',
    keywords: 'ssd 2tb parted gpt exfat ext4 mkfs fstab samba smbpasswd smb.conf testparm smartctl',
    sections: [
      { id: 'u09-ssd', badge: 'Etapa 09', title: 'Particionar SSD 2 TB (1 TB exFAT + 1 TB ext4)', table: { headers: ['Partição', 'Tamanho', 'Formato', 'Uso'], rows: [['DADOS_COMPARTILHADOS', '1 TB', 'exFAT', 'Windows + Linux direto; Mac via SMB'], ['DADOS_LINUX', '1 TB', 'ext4', 'Linux direto; compartilhável via Samba']] }, codeBlocks: [{ label: 'Formatar partições GPT', code: 'sudo parted /dev/sdX --script mklabel gpt\nsudo parted /dev/sdX --script mkpart primary exfat 1MiB 50%\nsudo parted /dev/sdX --script mkpart primary ext4 50% 100%\nsudo mkfs.exfat -n DADOS_COMPARTILHADOS /dev/sdX1\nsudo mkfs.ext4 -L DADOS_LINUX /dev/sdX2' }] },
      { id: 'u10-samba', badge: 'Samba', title: 'Servidor SMB para Mac e Windows', codeBlocks: [{ label: 'Instalar e validar Samba', code: 'sudo apt install -y samba\nsudo smbpasswd -a "$USER"\ntestparm && sudo systemctl restart smbd && hostname -I' }], bullets: ['Mac (Finder): smb://IP_DO_UBUNTU/Arquivos', 'Windows: \\\\IP_DO_UBUNTU\\Arquivos'] },
    ],
  },
  {
    id: 'ftp-01',
    number: 'FTP',
    category: 'deploy-ftp',
    title: 'Deploy FTP, DirectAdmin (/domains/) & Permissões PHP 8+',
    subtitle: 'Checklist completo ValueHost / Apache / Nginx, CHMOD 755/644 e .htaccess',
    keywords: 'ftp valuehost directadmin domains public_html chmod 755 644 htaccess php 8 permissoes json',
    sections: [
      { id: 'f01-estrutura', badge: 'DirectAdmin', title: 'Estrutura padrão /domains/<dominio>/public_html/', codeBlocks: [{ label: 'Árvore ValueHost', code: '/home/usuario/domains/\n  ├── dudgeeksp.com.br/public_html/index.php\n  └── master.qgdopapai.com.br/public_html/\n      ├── index.html\n      ├── hub_upload_api.php\n      └── uploads/.htaccess' }] },
      { id: 'f02-chmod', badge: 'Permissões', title: 'CHMOD 755 (pastas) e 644 (arquivos)', bullets: ['Pastas: CHMOD 755.', 'Arquivos PHP/HTML/CSS/JS: CHMOD 644 (nunca use 777).'], warning: 'CHMOD 777 gera erro 500 em servidores Apache com suPHP.' },
      { id: 'f03-htaccess', badge: 'Proteção', title: '.htaccess recomendado para uploads e JSON', codeBlocks: [{ label: 'uploads/.htaccess', code: 'Options -Indexes\n<FilesMatch "\\.(php|phtml|phar|cgi|pl|sh)$">\n  Require all denied\n</FilesMatch>' }] },
    ],
  },
  {
    id: 'windows-01',
    number: 'W1',
    category: 'windows',
    title: 'Guias de Windows: Atalhos, WSL 2 & Winget',
    subtitle: 'Produtividade no Windows 11, WSL 2 Ubuntu e instalação rápida de ambiente',
    keywords: 'windows wsl terminal powershell atalhos winget vscode',
    sections: [
      { id: 'w01-wsl', badge: 'WSL 2', title: 'WSL 2 + Ubuntu e Winget', codeBlocks: [{ label: 'PowerShell Administrador', code: 'wsl --install -d Ubuntu\nwinget install Git.Git OpenJS.NodeJS.LTS Microsoft.VisualStudioCode' }], bullets: ['Win + V: Histórico da área de transferência.', 'Win + Shift + S: Captura rápida.', 'Ctrl + Shift + Esc: Gerenciador de Tarefas.'] },
    ],
  },
  {
    id: 'design-01',
    number: 'D1',
    category: 'design-ux',
    title: 'Guias de Design & UI/UX: Tokens CSS & Mobile-First',
    subtitle: 'Padrões visuais DuGeekSP de alto contraste sob luz solar',
    keywords: 'design ui ux paleta cores tokens css mobile first contraste',
    sections: [
      { id: 'd01-tokens', badge: 'Tokens CSS', title: 'Paleta luminosa & alvos de toque >= 44px', codeBlocks: [{ label: 'Tokens base', code: ':root {\n  --bg-canvas: #f4f7fb;\n  --bg-surface: #ffffff;\n  --brand-blue: #2563eb;\n  --meet-green: #059669;\n}' }], bullets: ['Alvo de toque mínimo: 44px em botões mobile-first.', 'Feedback tátil imediato (.tactile:active).'] },
    ],
  },
  {
    id: 'devia-01',
    number: 'IA',
    category: 'dev-ia',
    title: 'Guias de Desenvolvimento & IA: Firebase & GitHub Actions',
    subtitle: 'Arquitetura Plug-and-Play, Firestore SDK v13.5.0 e Deploy FTP automático',
    keywords: 'ia prompts gemini aistudio firebase firestore github actions ftp deploy secrets',
    sections: [
      { id: 'ia01-github-ftp', badge: 'CI/CD', title: 'Deploy automático via GitHub Actions + FTP', codeBlocks: [{ label: '.github/workflows/deploy.yml', code: '- uses: SamKirkland/FTP-Deploy-Action@v4.3.5\n  with:\n    server: ${{ secrets.FTP_SERVER }}\n    username: ${{ secrets.FTP_USERNAME }}\n    password: ${{ secrets.FTP_PASSWORD }}\n    local-dir: ./dist/\n    server-dir: ./' }] },
      { id: 'ia01-firebase', badge: 'Firestore', title: 'Separação Núcleo (core/) vs Módulos (modulos/)', bullets: ['Toda comunicação com o Firebase passa por core/firebase-service.js (window.HubCore).', 'Cada módulo Plug-and-Play em modulos/<id>/ expõe manifest.json e module.js (mount).'] },
    ],
  },
];

export async function mount(container, HubCore) {
  const manDefs = HubCore.getModuleSettings('manuais', {
    defaultCategory: 'all',
    defaultExpanded: false,
  });

  const local = {
    expanded: Boolean(manDefs.defaultExpanded),
    activeCategory: manDefs.defaultCategory || 'all',
    searchQuery: '',
    manuals: [...BUILTIN_MANUALS],
    activeManualId: null,
  };

  function getModalHost() {
    return document.getElementById('hub-modal-mounts') || document.body;
  }

  function renderMain() {
    const q = local.searchQuery.trim().toLowerCase();
    const filtered = local.manuals.filter((m) => {
      const catOk = local.activeCategory === 'all' || m.category === local.activeCategory;
      if (!catOk) return false;
      if (!q) return true;
      return `${m.title} ${m.subtitle} ${m.keywords || ''}`.toLowerCase().includes(q);
    });

    const bodyHtml = !local.expanded
      ? ''
      : `<div style="padding:16px;border-top:1px solid var(--border-hairline);">
          <div class="hub-flex-between" style="margin-bottom:12px;">
            <div class="search-input-wrap" style="max-width:340px;">
              <svg class="search-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input id="man-search-input" type="search" class="field-input pl-10" placeholder="Buscar comando, rsync, fstab, FTP, UFW..." value="${HubCore.escapeHtml(local.searchQuery)}" />
            </div>
            <div class="hub-flex-row" style="flex-wrap:wrap;gap:6px;">
              ${CATEGORY_FILTERS.map((cf) => `<button type="button" class="btn btn--sm tactile ${local.activeCategory === cf.id ? 'btn--primary' : 'btn--secondary'}" data-man-cat="${cf.id}">${cf.label}</button>`).join('')}
            </div>
          </div>

          ${
            filtered.length === 0
              ? `<div class="hub-empty-box">Nenhum guia encontrado para "${HubCore.escapeHtml(local.searchQuery)}".</div>`
              : `<div class="hub-grid-2">
                  ${filtered
                    .map(
                      (m) => `
                    <div class="hub-card-item">
                      <div class="hub-flex-between" style="flex-wrap:nowrap;">
                        <div class="hub-flex-row" style="min-width:0;">
                          <span class="status-badge status-badge--master">${HubCore.escapeHtml(m.number)}</span>
                          <div style="min-width:0;">
                            <div class="font-display" style="font-size:14.5px;font-weight:700;color:var(--text-primary);">${HubCore.escapeHtml(m.title)}</div>
                            <div style="font-size:12px;color:var(--text-muted);">${HubCore.escapeHtml(m.subtitle)}</div>
                          </div>
                        </div>
                      </div>
                      <div class="hub-flex-between" style="margin-top:auto;padding-top:4px;">
                        <span style="font-size:11px;font-weight:600;color:var(--text-muted);">${(m.sections || []).length} seções</span>
                        <button type="button" class="btn btn--primary btn--sm tactile" data-open-manual="${HubCore.escapeHtml(m.id)}">Ler Guia ↗</button>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>`;

    container.innerHTML = `
      <section class="qa-version-layer ${local.expanded ? 'is-open' : ''}" aria-label="Manuais Técnicos">
        <button type="button" class="qa-version-header tactile" data-toggle-manuals aria-expanded="${local.expanded}">
          <div class="hub-flex-row">
            <span class="hub-icon-box">📖</span>
            <div>
              <div class="font-display" style="font-size:17px;font-weight:700;color:var(--text-primary);">Manuais & Guias Técnicos</div>
              <div style="font-size:12px;font-weight:600;color:var(--text-muted);">Linux Mint, Ubuntu 26.04.1, Deploy FTP PHP 8+, Windows/WSL, UX & IA (${local.manuals.length} guias)</div>
            </div>
          </div>
          <span class="qa-chevron">▾</span>
        </button>
        ${bodyHtml}
      </section>`;
  }

  function renderReaderModal() {
    let slot = document.getElementById('manuais-modal-slot');
    if (!slot) {
      slot = document.createElement('div');
      slot.id = 'manuais-modal-slot';
      getModalHost().appendChild(slot);
    }

    const manual = local.activeManualId
      ? local.manuals.find((m) => m.id === local.activeManualId)
      : null;

    if (!manual) {
      slot.innerHTML = '';
      return;
    }

    const sectionsHtml = (manual.sections || [])
      .map((sec) => {
        const blocks = [];
        if (sec.summary) {
          blocks.push(`<p style="margin:0;font-size:13.5px;color:var(--text-secondary);">${HubCore.escapeHtml(sec.summary)}</p>`);
        }
        if (Array.isArray(sec.paragraphs)) {
          sec.paragraphs.forEach((p) => {
            blocks.push(`<p style="margin:0;font-size:13.5px;color:var(--text-secondary);">${HubCore.escapeHtml(p)}</p>`);
          });
        }
        if (Array.isArray(sec.bullets)) {
          blocks.push(`<ul style="margin:0;padding-left:20px;font-size:13px;color:var(--text-secondary);">${sec.bullets.map((b) => `<li>${HubCore.escapeHtml(b)}</li>`).join('')}</ul>`);
        }
        if (Array.isArray(sec.orderedSteps)) {
          blocks.push(`<ol style="margin:0;padding-left:20px;font-size:13px;color:var(--text-secondary);">${sec.orderedSteps.map((s) => `<li>${HubCore.escapeHtml(s)}</li>`).join('')}</ol>`);
        }
        if (sec.table) {
          blocks.push(`
            <div style="overflow-x:auto;">
              <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
                <thead><tr>${sec.table.headers.map((h) => `<th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--border-hairline);">${HubCore.escapeHtml(h)}</th>`).join('')}</tr></thead>
                <tbody>${sec.table.rows.map((r) => `<tr>${r.map((cell) => `<td style="padding:6px 8px;border-bottom:1px solid var(--border-hairline);">${HubCore.escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
              </table>
            </div>`);
        }
        if (Array.isArray(sec.codeBlocks)) {
          sec.codeBlocks.forEach((cb, cbIdx) => {
            const copyKey = `${sec.id}_${cbIdx}`;
            blocks.push(`
              <div>
                <div class="hub-flex-between" style="margin-bottom:4px;">
                  <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">${HubCore.escapeHtml(cb.label || 'Comando')}</span>
                  <button type="button" class="btn btn--secondary btn--sm tactile" data-copy-code="${HubCore.escapeHtml(copyKey)}">Copiar</button>
                </div>
                <pre class="hub-code-box" id="code-${HubCore.escapeHtml(copyKey)}">${HubCore.escapeHtml(cb.code)}</pre>
              </div>`);
          });
        }
        if (sec.warning) {
          blocks.push(`<div class="hub-alert-warn">${HubCore.escapeHtml(sec.warning)}</div>`);
        }
        return `
          <div style="padding:14px;border-radius:14px;border:1px solid var(--border-hairline);background:var(--bg-elevated);display:flex;flex-direction:column;gap:8px;">
            <div class="hub-flex-row">
              <span class="status-badge status-badge--master">${HubCore.escapeHtml(sec.badge || 'Guia')}</span>
              <strong class="font-display" style="font-size:15px;">${HubCore.escapeHtml(sec.title)}</strong>
            </div>
            ${blocks.join('')}
          </div>`;
      })
      .join('');

    slot.innerHTML = `
      <div class="qg-modal-backdrop" data-close-manual-modal role="dialog" aria-modal="true" aria-label="Leitor de Manual">
        <div class="qg-modal-card is-wide" onclick="event.stopPropagation()">
          <div class="qg-modal-head">
            <div>
              <div class="hub-flex-row" style="margin-bottom:4px;">
                <span class="status-badge status-badge--master">Módulo ${HubCore.escapeHtml(manual.number)}</span>
              </div>
              <h3 class="qg-modal-title">${HubCore.escapeHtml(manual.title)}</h3>
              <p class="qg-modal-subtitle">${HubCore.escapeHtml(manual.subtitle)}</p>
            </div>
            <button type="button" class="btn btn--secondary btn--sm tactile" data-close-manual-btn>✕ Fechar</button>
          </div>
          <div class="qg-modal-body">${sectionsHtml}</div>
        </div>
      </div>`;
  }

  container.addEventListener('input', (e) => {
    if (e.target.id === 'man-search-input') {
      local.searchQuery = e.target.value;
      renderMain();
      const inp = document.getElementById('man-search-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
  });

  container.addEventListener('click', (e) => {
    if (e.target.closest('[data-toggle-manuals]')) {
      local.expanded = !local.expanded;
      renderMain();
      return;
    }
    const catBtn = e.target.closest('[data-man-cat]');
    if (catBtn) {
      local.activeCategory = catBtn.getAttribute('data-man-cat');
      renderMain();
      return;
    }
    const openBtn = e.target.closest('[data-open-manual]');
    if (openBtn) {
      local.activeManualId = openBtn.getAttribute('data-open-manual');
      renderReaderModal();
    }
  });

  getModalHost().addEventListener('click', async (e) => {
    const slot = document.getElementById('manuais-modal-slot');
    if (!slot || !slot.contains(e.target)) return;

    if (e.target.hasAttribute('data-close-manual-modal') || e.target.closest('[data-close-manual-btn]')) {
      local.activeManualId = null;
      renderReaderModal();
      return;
    }
    const copyBtn = e.target.closest('[data-copy-code]');
    if (copyBtn) {
      const key = copyBtn.getAttribute('data-copy-code');
      const pre = document.getElementById(`code-${key}`);
      if (pre) await HubCore.copyText(pre.textContent || '', 'Comando');
    }
  });

  HubCore.sharedManuals = local.manuals;

  HubCore.on('manuais:focus', () => {
    local.expanded = true;
    renderMain();
  });

  HubCore.on('manuais:open', (manualId) => {
    local.expanded = true;
    if (manualId) {
      local.activeManualId = manualId;
    }
    renderMain();
    renderModal();
  });

  HubCore.on('module:settings-changed', ({ moduleId, settings }) => {
    if (moduleId !== 'manuais' || !settings) return;
    if (settings.defaultCategory) local.activeCategory = settings.defaultCategory;
    if (typeof settings.defaultExpanded === 'boolean') local.expanded = settings.defaultExpanded;
    renderMain();
  });

  renderMain();
}

export async function mountSettings(container, HubCore) {
  let cfg = HubCore.getModuleSettings('manuais', {
    defaultCategory: 'all',
    defaultExpanded: false,
  });

  container.innerHTML = `
    <div class="hub-stack-md">
      <div>
        <h3 class="settings-block-title">📖 Preferências dos Manuais Técnicos</h3>
        <p style="margin:3px 0 0;font-size:12px;color:var(--text-muted);">Defina o filtro inicial de guias e se a sanfona abre expandida por padrão.</p>
      </div>
      <div class="hub-grid-2">
        <div>
          <label for="man-set-cat" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;">Categoria Inicial</label>
          <select id="man-set-cat" class="field-select">
            ${CATEGORY_FILTERS.map((cf) => `<option value="${cf.id}" ${cfg.defaultCategory === cf.id ? 'selected' : ''}>${HubCore.escapeHtml(cf.label)}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;align-items:flex-end;">
          <label class="hub-flex-row" style="font-size:12.5px;font-weight:600;cursor:pointer;min-height:42px;">
            <input id="man-set-exp" type="checkbox" ${cfg.defaultExpanded ? 'checked' : ''} />
            <span>Iniciar Manuais expandidos por padrão</span>
          </label>
        </div>
      </div>
      <div class="hub-flex-between">
        <span></span>
        <button type="button" class="btn btn--primary btn--sm tactile" id="man-set-save">💾 Salvar Preferências</button>
      </div>
    </div>`;

  container.onclick = async (e) => {
    if (!e.target.closest('#man-set-save')) return;
    cfg = {
      defaultCategory: document.getElementById('man-set-cat')?.value || 'all',
      defaultExpanded: Boolean(document.getElementById('man-set-exp')?.checked),
    };
    await HubCore.saveModuleSettings('manuais', cfg);
    HubCore.toast('Preferências dos Manuais salvas!', 'success');
  };
}
