// API URL
const API_URL = 'https://embedtv.digital/jogos';

// Elementos DOM
const gamesContainer = document.getElementById('games-container');
const gameModal = document.getElementById('game-modal');
const modalTitle = document.getElementById('modal-title');
const playerOptions = document.getElementById('player-options');
const gameIframe = document.getElementById('game-iframe');
const closeModal = document.querySelector('.close');

// Função para formatar timestamp para data/hora legível
function formatTime(timestamp) {
    const date = new Date(timestamp * 1000);
    const now = new Date();
    
    const options = {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit'
    };
    
    return date.toLocaleString('pt-BR', options);
}

// Função para verificar se o jogo está ao vivo
function isLive(startTime, endTime) {
    const now = Math.floor(Date.now() / 1000);
    return now >= startTime && now <= endTime;
}

// Função para obter status do jogo
function getGameStatus(startTime, endTime) {
    const now = Math.floor(Date.now() / 1000);
    
    if (now < startTime) {
        return { status: 'upcoming', text: 'Próximo', class: 'upcoming' };
    } else if (now >= startTime && now <= endTime) {
        return { status: 'live', text: 'AO VIVO', class: 'live' };
    } else {
        return { status: 'finished', text: 'Finalizado', class: 'finished' };
    }
}

// Função para criar card do jogo
function createGameCard(game) {
    const gameStatus = getGameStatus(game.time.start, game.time.end);
    const startTime = formatTime(game.time.start);
    
    // Escapar caracteres especiais para uso seguro em atributos HTML
    const escapedTitle = game.title.replace(/'/g, '&#39;').replace(/"/g, '&quot;');
    const escapedPlayers = JSON.stringify(game.players).replace(/'/g, '&#39;').replace(/"/g, '&quot;');
    
    return `
        <div class="game-card ${gameStatus.class}">
            <div class="game-image">
                <img src="${game.image}" alt="${escapedTitle}" loading="lazy">
                <div class="game-status ${gameStatus.class}">
                    ${gameStatus.text}
                </div>
            </div>
            <div class="game-info">
                <h3 class="game-title">${game.title}</h3>
                <p class="game-time">⏰ ${startTime}</p>
                <button class="botao watch-btn" data-title="${escapedTitle}" data-players="${escapedPlayers}">
                    ASSISTIR
                </button>
            </div>
        </div>
    `;
}

// Função para buscar jogos da API
async function fetchGames() {
    try {
        gamesContainer.innerHTML = '<div class="loading"><p>Carregando jogos...</p></div>';
        
        const response = await fetch(API_URL);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const games = await response.json();
        
        if (!games || games.length === 0) {
            gamesContainer.innerHTML = '<div class="no-games"><p>Nenhum jogo disponível no momento.</p></div>';
            return;
        }
        
        // Ordenar jogos: ao vivo primeiro, depois próximos, depois finalizados
        games.sort((a, b) => {
            const statusA = getGameStatus(a.time.start, a.time.end);
            const statusB = getGameStatus(b.time.start, b.time.end);
            
            const priority = { live: 3, upcoming: 2, finished: 1 };
            
            if (priority[statusA.status] !== priority[statusB.status]) {
                return priority[statusB.status] - priority[statusA.status];
            }
            
            return a.time.start - b.time.start;
        });
        
        const gamesHTML = games.map(game => createGameCard(game)).join('');
        gamesContainer.innerHTML = gamesHTML;
        
    } catch (error) {
        console.error('Erro ao buscar jogos:', error);
        gamesContainer.innerHTML = `
            <div class="error">
                <p>Erro ao carregar jogos. Tente novamente mais tarde.</p>
                <button class="botao" onclick="fetchGames()">Tentar Novamente</button>
            </div>
        `;
    }
}

// Função para abrir modal do jogo
function openGameModal(title, playersJson) {
    try {
        const players = JSON.parse(playersJson);
        
        modalTitle.textContent = title;
        
        // Criar opções de players
        let optionsHTML = '';
        players.forEach((player, index) => {
            const playerName = getPlayerName(player);
            optionsHTML += `
                <a href="#" onclick="loadPlayer('${player}', this)" ${index === 0 ? 'class="active"' : ''}>
                    ${playerName}
                </a>
            `;
        });
        
        playerOptions.innerHTML = optionsHTML;
        
        // Carregar primeiro player por padrão
        if (players.length > 0) {
            loadPlayer(players[0]);
        }
        
        gameModal.style.display = 'block';
        document.body.style.overflow = 'hidden';
        
    } catch (error) {
        console.error('Erro ao abrir modal:', error);
        alert('Erro ao carregar o jogo. Tente novamente.');
    }
}

// Função para obter nome amigável do player
function getPlayerName(playerUrl) {
    const url = playerUrl.toLowerCase();
    
    if (url.includes('tnt')) return 'TNT Sports';
    if (url.includes('space')) return 'Space';
    if (url.includes('max1')) return 'Max 1';
    if (url.includes('max2')) return 'Max 2';
    if (url.includes('espn')) return 'ESPN';
    if (url.includes('sportv')) return 'SporTV';
    if (url.includes('paramount')) return 'Paramount+';
    
    // Extrair nome do final da URL
    const parts = url.split('/');
    const lastPart = parts[parts.length - 1];
    return lastPart.charAt(0).toUpperCase() + lastPart.slice(1);
}

// Função para carregar player
function loadPlayer(playerUrl, buttonElement = null) {
    gameIframe.src = playerUrl;
    
    // Atualizar botão ativo
    if (buttonElement) {
        document.querySelectorAll('.options_iframe a').forEach(btn => {
            btn.classList.remove('active');
        });
        buttonElement.classList.add('active');
    }
}

// Função para fechar modal
function closeGameModal() {
    gameModal.style.display = 'none';
    document.body.style.overflow = 'auto';
    gameIframe.src = '';
}

// Event listeners
closeModal.addEventListener('click', closeGameModal);

window.addEventListener('click', (event) => {
    if (event.target === gameModal) {
        closeGameModal();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && gameModal.style.display === 'block') {
        closeGameModal();
    }
});

// Variáveis globais para o banner
let currentGameIndex = 0;
let gamesForBanner = [];

// Função para atualizar o banner rotativo
function updateGamesBanner() {
    const bannerText = document.getElementById('bannerText');
    
    // Verificar se o elemento existe
    if (!bannerText) {
        return;
    }
    
    if (gamesForBanner.length === 0) {
        bannerText.textContent = 'Nenhum jogo ao vivo no momento';
        return;
    }
    
    const currentGame = gamesForBanner[currentGameIndex];
    const gameTime = formatGameTime(currentGame.time ? currentGame.time.start : currentGame.date);
    
    bannerText.style.animation = 'none';
    bannerText.offsetHeight; // Trigger reflow
    bannerText.style.animation = 'fadeInOut 0.5s ease-in-out';
    
    bannerText.textContent = `Assistir ${currentGame.title} ${gameTime}`;
    
    currentGameIndex = (currentGameIndex + 1) % gamesForBanner.length;
}

// Função para formatar horário do jogo
function formatGameTime(timeData) {
    let gameDate;
    
    if (typeof timeData === 'number') {
        // Se for timestamp
        gameDate = new Date(timeData * 1000);
    } else if (typeof timeData === 'string') {
        // Se for string de data
        gameDate = new Date(timeData);
    } else {
        return 'AO VIVO';
    }
    
    const now = new Date();
    
    if (gameDate <= now) {
        return 'AO VIVO';
    } else {
        return gameDate.toLocaleTimeString('pt-BR', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }
}

// Função para carregar jogos para o banner
function loadGamesForBanner() {
    fetch(API_URL)
        .then(response => response.json())
        .then(data => {
            if (data && data.length > 0) {
                gamesForBanner = data.slice(0, 10); // Máximo 10 jogos no banner
                updateGamesBanner();
            } else {
                // Se não há jogos da API, usar dados de exemplo
                gamesForBanner = [
                    {
                        title: "Aguardando jogos...",
                        time: { start: Math.floor(Date.now() / 1000) },
                        players: [""]
                    }
                ];
                updateGamesBanner();
            }
        })
        .catch(error => {
            console.error('Erro ao carregar jogos:', error);
            // Em caso de erro, mostrar dados de exemplo
            gamesForBanner = [
                {
                    title: "Flamengo X Palmeiras",
                    time: { start: Math.floor(Date.now() / 1000) + 3600 },
                    players: [""]
                },
                {
                    title: "Corinthians X São Paulo", 
                    time: { start: Math.floor(Date.now() / 1000) - 1800 },
                    players: [""]
                },
                {
                    title: "Real Madrid X Barcelona",
                    time: { start: Math.floor(Date.now() / 1000) + 7200 },
                    players: [""]
                }
            ];
            updateGamesBanner();
        });
}

// Inicializar página
document.addEventListener('DOMContentLoaded', () => {
    // Verificar se estamos na página correta (que tem o banner)
    const bannerElement = document.getElementById('gamesBanner');
    
    fetchGames();
    
    // Só inicializar o banner se o elemento existir
    if (bannerElement) {
        loadGamesForBanner();
        
        // Atualizar banner a cada 5 segundos
        setInterval(updateGamesBanner, 5000);
        
        // Recarregar jogos do banner a cada 2 minutos
        setInterval(loadGamesForBanner, 2 * 60 * 1000);
    }
    
    // Atualizar jogos a cada 5 minutos
    setInterval(fetchGames, 5 * 60 * 1000);
    
    // Event listener para botões ASSISTIR
    document.addEventListener('click', (event) => {
        if (event.target.classList.contains('watch-btn')) {
            const title = event.target.getAttribute('data-title').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
            const playersJson = event.target.getAttribute('data-players').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
            openGameModal(title, playersJson);
        }
    });
});

// Função global para ser chamada pelo HTML
window.openGameModal = openGameModal;