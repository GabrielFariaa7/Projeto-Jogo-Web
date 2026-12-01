const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

//Carregando as imagens do caramelo, do fundo, do carro, da moto, da chinela e da tela de morte
const carameloImg = new Image();
carameloImg.src = 'caramelo_andando_sprite.png';

const fundoImg = new Image();
fundoImg.src = 'fundo.png';

const carroImg = new Image();
carroImg.src = 'taxi_sprite.png';

const motoImg = new Image();
motoImg.src = 'moto_sprite.png';

const chinelaImg = new Image();
chinelaImg.src = 'chinela_sprite.png';

const telaMorteImg = new Image();
telaMorteImg.src = 'telaDeMorte.png';

const logoImg = new Image();
logoImg.src = 'logo.png';

const ossoImg = new Image();
ossoImg.src = 'osso.png';

//Sistema de moedas (ossos) e skins (para adicionar novas skins, basta incluir mais um item na lista)
let totalOssos = Number(localStorage.getItem('ossosCaramelo')) || 0;
let ossosNoMapa = [];

const skins = [
    { id: 'padrao', nome: 'Padrão', preco: 0, src: 'caramelo_andando_sprite.png', comprada: true },
    { id: 'brasil', nome: 'Brasil', preco: 15, src: 'caramelo_brasil.png', comprada: false },
    { id: 'einstein', nome: 'Einstein', preco: 30, src: 'caramelo_einsten.png', comprada: false }
];

let skinsCompradas = JSON.parse(localStorage.getItem('skinsCompradas')) || ['padrao'];
let skinAtual = localStorage.getItem('skinAtualCaramelo') || 'padrao';
let indiceSkinLoja = 0;

//Configurando o fundo de acordo com a proporção da imagem
const fundo = {
    x: 0,
    largura: 900,
    altura: canvas.height,
    velocidade: 4
};

//Configurando a altura do chão
const chaoY = 295;

//Configurando os quadros da animação do caramelo
const sprite = {
    totalQuadros: 8,      
    quadroAtual: 0,       
    larguraQuadro: 400,    
    alturaQuadro: 245,
    recorteY: 0,
    recorteAltura: 245,
    contadorFrames: 0,
    velocidadeAnimacao: 6
};

//Configurando os quadros da animação do carro
const carroSprite = {
    totalQuadros: 8,       
    quadroAtual: 0,        
    larguraQuadro: 272,    
    alturaQuadro: 194,     
    contadorFrames: 0,
    velocidadeAnimacao: 5
};

//Configurando os quadros da animação da moto
const motoSprite = {
    totalQuadros: 8,
    quadroAtual: 0,
    larguraQuadro: 100,
    alturaQuadro: 100,
    contadorFrames: 0,
    velocidadeAnimacao: 5
};

//Configurando os quadros da animação da chinela 
const chinelaSprite = {
    totalQuadros: 8,
    quadroAtual: 0,
    larguraQuadro: 100,
    alturaQuadro: 100,
    contadorFrames: 0,
    velocidadeAnimacao: 4
};

//Criando o objeto do player (caramelo)
const caramelo = {
    x: 60,
    y: chaoY - 52,
    largura: 82,
    altura: 52,
    velocidadeY: 0,
    gravidade: 0.8,
    forcaPulo: -15,
    noChao: true
};

//Calcula a área útil da sprite (remove espaços transparentes acima/abaixo para não achatar)
function calcularRecorteSkin(skin) {
    const img = skin.img;
    skin.larguraQuadro = img.naturalWidth / sprite.totalQuadros;
    skin.recorteY = 0;
    skin.recorteAltura = img.naturalHeight;

    try {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = img.naturalWidth;
        tempCanvas.height = img.naturalHeight;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(img, 0, 0);

        const dados = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height).data;
        let minY = tempCanvas.height;
        let maxY = 0;

        for (let y = 0; y < tempCanvas.height; y++) {
            for (let x = 0; x < tempCanvas.width; x++) {
                const alpha = dados[(y * tempCanvas.width + x) * 4 + 3];
                if (alpha > 10) {
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        if (maxY > minY) {
            skin.recorteY = Math.max(0, minY - 2);
            skin.recorteAltura = Math.min(img.naturalHeight - skin.recorteY, (maxY - minY) + 4);
        }
    } catch (erro) {
        //Mantém o recorte padrão caso o navegador bloqueie leitura local
    }

    if (skin.id === skinAtual) {
        aplicarRecorteSkinAtiva(skin);
    }
}

//Aplica o recorte e a proporção correta da skin equipada no jogador
function aplicarRecorteSkinAtiva(skin) {
    if (!skin || !skin.larguraQuadro || !skin.recorteAltura) return;

    sprite.larguraQuadro = skin.larguraQuadro;
    sprite.alturaQuadro = skin.img.naturalHeight;
    sprite.recorteY = skin.recorteY;
    sprite.recorteAltura = skin.recorteAltura;

    caramelo.largura = 82;
    caramelo.altura = Math.round(caramelo.largura * (skin.recorteAltura / skin.larguraQuadro));
    if (caramelo.noChao) {
        caramelo.y = chaoY - caramelo.altura;
    }
}

//Pré-carrega as imagens de preview das skins e aplica a skin salva
skins.forEach((skin) => {
    skin.img = new Image();
    skin.img.onload = () => calcularRecorteSkin(skin);
    skin.img.src = skin.src;
    if (skinsCompradas.includes(skin.id)) skin.comprada = true;
    if (skin.id === skinAtual) carameloImg.src = skin.src;
});

//Tela atual: 'inicio', 'comoJogar', 'loja' ou 'jogando'
let telaAtual = 'inicio';

//Estado de game over
let gameOver = false;

//Botões da tela de início, como jogar e loja
const botaoJogar = { x: 300, y: 132, largura: 200, altura: 44, texto: 'JOGAR' };
const botaoComoJogar = { x: 300, y: 188, largura: 200, altura: 40, texto: 'COMO JOGAR' };
const botaoLoja = { x: 300, y: 240, largura: 200, altura: 40, texto: 'LOJA' };
const botaoVoltar = { x: 330, y: 246, largura: 140, altura: 38, texto: 'VOLTAR' };
const botaoComprarEquipar = { x: 300, y: 186, largura: 200, altura: 42, texto: '' };
const botaoSetaEsq = { x: 245, y: 104, largura: 44, altura: 44, texto: '<' };
const botaoSetaDir = { x: 511, y: 104, largura: 44, altura: 44, texto: '>' };
const botaoVoltarLoja = { x: 330, y: 242, largura: 140, altura: 38, texto: 'VOLTAR' };

//Área onde o botão REINICIAR aparece na imagem da tela de morte
const botaoReiniciar = { x: 311, y: 244, largura: 177, altura: 49 };

//Guarda qual botão foi clicado para fazer a animação de apertar
let botaoApertado = null;

//Pontuação e recorde
let pontos = 0;
let contadorPontos = 0;
let recorde = Number(localStorage.getItem('recordeCaramelo')) || 0;
const pontosParaChinela = 300;

//Listas que guardam os obstáculos na tela
let carros = [];
let motos = [];
let chinelas = [];
let tempoProximoObstaculo = sortearTempoObstaculo();
let tempoProximoOsso = sortearTempoOsso();
let ultimoTipoObstaculo = null;

//Distância mínima entre obstáculos para não virem colados ou no mesmo tempo
const distanciaMinimaSpawn = 260;

//Função que verifica se já tem algum obstáculo muito perto do spawn
function spawnOcupado() {
    for (let i = 0; i < carros.length; i++) {
        if (carros[i].x + carros[i].largura > canvas.width - distanciaMinimaSpawn) {
            return true;
        }
    }

    for (let i = 0; i < motos.length; i++) {
        if (motos[i].x + motos[i].largura > canvas.width - distanciaMinimaSpawn) {
            return true;
        }
    }

    for (let i = 0; i < chinelas.length; i++) {
        if (chinelas[i].x + chinelas[i].largura > canvas.width - distanciaMinimaSpawn) {
            return true;
        }
    }

    return false;
}

//Função que sorteia um tempo para criar o próximo obstáculo
function sortearTempoObstaculo() {
    const tempoMinimo = 70;  
    const tempoMaximo = 210; 
    return Math.floor(Math.random() * (tempoMaximo - tempoMinimo + 1)) + tempoMinimo;
}

//Função que sorteia um tempo para criar o próximo osso na pista
function sortearTempoOsso() {
    const tempoMinimo = 65;
    const tempoMaximo = 135;
    return Math.floor(Math.random() * (tempoMaximo - tempoMinimo + 1)) + tempoMinimo;
}

//Função que cria um novo osso coletável fora da tela
function criarOsso() {
    const larguraOsso = 54;
    const alturaOsso = 54;
    const alturasPossiveis = [
        chaoY - alturaOsso - 6,
        chaoY - caramelo.altura - 62
    ];
    const alturaEscolhida = alturasPossiveis[Math.floor(Math.random() * alturasPossiveis.length)];

    ossosNoMapa.push({
        x: canvas.width + 20,
        y: alturaEscolhida,
        largura: larguraOsso,
        altura: alturaOsso,
        velocidade: 6
    });
}

//Função que escolhe aleatoriamente entre carro, moto e chinela (após 300 pts) sem repetir o último
function sortearTipoObstaculo() {
    const opcoes = pontos >= pontosParaChinela
        ? ['carro', 'moto', 'chinela']
        : ['carro', 'moto'];

    const filtradas = opcoes.filter((tipo) => tipo !== ultimoTipoObstaculo);
    const escolhida = filtradas[Math.floor(Math.random() * filtradas.length)];
    ultimoTipoObstaculo = escolhida;
    return escolhida;
}

//Função que cria um novo carro fora da tela
function criarCarro() {
    const larguraCarro = 98;
    const alturaCarro = 70;

    carros.push({
        x: canvas.width,
        y: chaoY - alturaCarro,
        largura: larguraCarro,
        altura: alturaCarro,
        velocidade: 6,
        pontuou: false
    });
}

//Função que cria uma nova moto fora da tela
function criarMoto() {
    const larguraMoto = 85;
    const alturaMoto = Math.round(larguraMoto * (motoSprite.alturaQuadro / motoSprite.larguraQuadro));

    motos.push({
        x: canvas.width,
        y: chaoY - alturaMoto,
        largura: larguraMoto,
        altura: alturaMoto,
        velocidade: 7,
        pontuou: false
    });
}

//Função que cria uma nova chinela voadora fora da tela
function criarChinela() {
    const larguraChinela = 58;
    const alturaChinela = Math.round(larguraChinela * (chinelaSprite.alturaQuadro / chinelaSprite.larguraQuadro));
    const alturaVoo = chaoY - caramelo.altura - 18;

    chinelas.push({
        x: canvas.width,
        y: alturaVoo,
        largura: larguraChinela,
        altura: alturaChinela,
        velocidade: 8,
        pontuou: false
    });
}

//Função que cria o próximo obstáculo sorteado
function criarProximoObstaculo() {
    const tipo = sortearTipoObstaculo();

    if (tipo === 'carro') {
        criarCarro();
    } else if (tipo === 'moto') {
        criarMoto();
    } else if (tipo === 'chinela') {
        criarChinela();
    }
}

//Função que atualiza e salva o recorde se a pontuação atual for maior
function atualizarRecorde() {
    if (pontos > recorde) {
        recorde = pontos;
        localStorage.setItem('recordeCaramelo', recorde);
    }
}

//Função que reinicia o jogo inteiro quando clica no botão REINICIAR
function reiniciarJogo() {
    gameOver = false;
    atualizarRecorde();
    pontos = 0;
    contadorPontos = 0;
    ultimoTipoObstaculo = null;

    carros = [];
    motos = [];
    chinelas = [];
    ossosNoMapa = [];
    tempoProximoObstaculo = sortearTempoObstaculo();
    tempoProximoOsso = sortearTempoOsso();

    fundo.x = 0;

    caramelo.y = chaoY - caramelo.altura;
    caramelo.velocidadeY = 0;
    caramelo.noChao = true;

    sprite.quadroAtual = 0;
    sprite.contadorFrames = 0;
    carroSprite.quadroAtual = 0;
    carroSprite.contadorFrames = 0;
    motoSprite.quadroAtual = 0;
    motoSprite.contadorFrames = 0;
    chinelaSprite.quadroAtual = 0;
    chinelaSprite.contadorFrames = 0;
}

//Função que verifica se o caramelo encostou em algum obstáculo
function verificarColisao(player, obstaculo) {
    const margemX = 14;
    const margemY = 12;

    return (
        player.x + margemX < obstaculo.x + obstaculo.largura - margemX &&
        player.x + player.largura - margemX > obstaculo.x + margemX &&
        player.y + margemY < obstaculo.y + obstaculo.altura - margemY &&
        player.y + player.altura - margemY > obstaculo.y + margemY
    );
}

//Função que verifica se o caramelo pegou um osso
function verificarColisaoOsso(player, osso) {
    const margem = 6;

    return (
        player.x + margem < osso.x + osso.largura - margem &&
        player.x + player.largura - margem > osso.x + margem &&
        player.y + margem < osso.y + osso.altura - margem &&
        player.y + player.altura - margem > osso.y + margem
    );
}

//Função que faz o cachorro pular
function pular() {
    if (gameOver) return;

    if (caramelo.noChao) {
        caramelo.velocidadeY = caramelo.forcaPulo;
        caramelo.noChao = false;
    }
}

//Função que começa a partida saindo da tela de início
function iniciarJogo() {
    reiniciarJogo();
    telaAtual = 'jogando';
}

//Função que verifica se o clique foi dentro de um botão
function clicouNoBotao(x, y, botao) {
    return x >= botao.x && x <= botao.x + botao.largura && y >= botao.y && y <= botao.y + botao.altura;
}

//Função que deixa o botão afundado um pouquinho antes de fazer a ação
function apertarBotao(botao, acao) {
    botaoApertado = botao;
    setTimeout(() => {
        botaoApertado = null;
        acao();
    }, 150);
}

//Função que trata o clique/toque de acordo com a tela atual
function aoClicar(evento) {
    const rect = canvas.getBoundingClientRect();
    const clienteX = evento.touches ? evento.touches[0].clientX : evento.clientX;
    const clienteY = evento.touches ? evento.touches[0].clientY : evento.clientY;
    const x = ((clienteX - rect.left) / rect.width) * canvas.width;
    const y = ((clienteY - rect.top) / rect.height) * canvas.height;

    if (telaAtual === 'inicio') {
        if (clicouNoBotao(x, y, botaoJogar)) apertarBotao(botaoJogar, iniciarJogo);
        if (clicouNoBotao(x, y, botaoComoJogar)) apertarBotao(botaoComoJogar, () => telaAtual = 'comoJogar');
        if (clicouNoBotao(x, y, botaoLoja)) apertarBotao(botaoLoja, () => {
            indiceSkinLoja = Math.max(0, skins.findIndex((s) => s.id === skinAtual));
            telaAtual = 'loja';
        });
    } else if (telaAtual === 'comoJogar') {
        if (clicouNoBotao(x, y, botaoVoltar)) apertarBotao(botaoVoltar, () => telaAtual = 'inicio');
    } else if (telaAtual === 'loja') {
        if (clicouNoBotao(x, y, botaoVoltarLoja)) apertarBotao(botaoVoltarLoja, () => telaAtual = 'inicio');

        if (clicouNoBotao(x, y, botaoSetaEsq)) {
            apertarBotao(botaoSetaEsq, () => {
                indiceSkinLoja = (indiceSkinLoja - 1 + skins.length) % skins.length;
            });
        }

        if (clicouNoBotao(x, y, botaoSetaDir)) {
            apertarBotao(botaoSetaDir, () => {
                indiceSkinLoja = (indiceSkinLoja + 1) % skins.length;
            });
        }

        const skinSelecionada = skins[indiceSkinLoja];
        if (clicouNoBotao(x, y, botaoComprarEquipar)) {
            apertarBotao(botaoComprarEquipar, () => {
                if (!skinSelecionada.comprada) {
                    if (totalOssos >= skinSelecionada.preco) {
                        totalOssos -= skinSelecionada.preco;
                        skinSelecionada.comprada = true;
                        skinsCompradas.push(skinSelecionada.id);
                        localStorage.setItem('ossosCaramelo', totalOssos);
                        localStorage.setItem('skinsCompradas', JSON.stringify(skinsCompradas));

                        skinAtual = skinSelecionada.id;
                        carameloImg.src = skinSelecionada.src;
                        aplicarRecorteSkinAtiva(skinSelecionada);
                        localStorage.setItem('skinAtualCaramelo', skinAtual);
                    }
                } else if (skinAtual !== skinSelecionada.id) {
                    skinAtual = skinSelecionada.id;
                    carameloImg.src = skinSelecionada.src;
                    aplicarRecorteSkinAtiva(skinSelecionada);
                    localStorage.setItem('skinAtualCaramelo', skinAtual);
                }
            });
        }
    } else if (gameOver) {
        if (clicouNoBotao(x, y, botaoReiniciar)) apertarBotao(botaoReiniciar, reiniciarJogo);
    } else {
        pular();
    }
}

//Configurando o teclado: ENTER/ESPAÇO começa e reinicia, ESPAÇO/SETA PRA CIMA pula
document.addEventListener('keydown', (evento) => {
    const confirmar = evento.code === 'Enter' || evento.code === 'Space';

    if (telaAtual === 'inicio') {
        if (confirmar) iniciarJogo();
        return;
    }

    if (telaAtual === 'comoJogar' || telaAtual === 'loja') {
        if (confirmar) telaAtual = 'inicio';
        return;
    }

    if (gameOver) {
        if (confirmar) reiniciarJogo();
        return;
    }

    if (evento.code === 'Space' || evento.code === 'ArrowUp') {
        pular();
    }
});

//O preventDefault evita que o celular conte o toque como dois cliques
canvas.addEventListener('touchstart', (evento) => {
    evento.preventDefault();
    aoClicar(evento);
});

canvas.addEventListener('mousedown', aoClicar);

//Função que desenha os pontos, o recorde e os ossos no canto superior direito
function desenharPontuacao() {
    ctx.save();
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;

    const textoPontos = `PONTOS: ${pontos}`;
    const textoRecorde = `RECORDE: ${recorde}`;
    const textoOssos = `OSSOS: ${totalOssos}`;

    ctx.strokeText(textoPontos, canvas.width - 20, 32);
    ctx.fillText(textoPontos, canvas.width - 20, 32);

    ctx.font = 'bold 16px Arial';
    ctx.strokeText(textoRecorde, canvas.width - 20, 56);
    ctx.fillText(textoRecorde, canvas.width - 20, 56);

    ctx.fillStyle = '#ffc21a';
    ctx.strokeText(textoOssos, canvas.width - 20, 80);
    ctx.fillText(textoOssos, canvas.width - 20, 80);
    ctx.restore();
}

//Função que deixa o fundo andando e o caramelo correndo atrás do menu
function animarMenu() {
    fundo.x -= fundo.velocidade / 2;

    if (fundo.x <= -fundo.largura) {
        fundo.x = 0;
    }

    sprite.contadorFrames++;
    if (sprite.contadorFrames >= sprite.velocidadeAnimacao) {
        sprite.quadroAtual = (sprite.quadroAtual + 1) % sprite.totalQuadros;
        sprite.contadorFrames = 0;
    }
}

//Função que atualiza a física e a movimentação
function atualizar() {
    if (telaAtual !== 'jogando') {
        animarMenu();
        return;
    }

    if (gameOver) return;

    //Quanto mais pontos, mais rápido (no máximo 2x mais rápido)
    const acelerar = Math.min(1 + pontos / 1000, 2);

    //Soma +1 ponto a cada 6 frames de corrida
    contadorPontos++;
    if (contadorPontos >= 6) {
        pontos++;
        contadorPontos = 0;
        atualizarRecorde();
    }

    fundo.x -= fundo.velocidade * acelerar;

    if (fundo.x <= -fundo.largura) {
        fundo.x = 0;
    }

    caramelo.velocidadeY += caramelo.gravidade;
    caramelo.y += caramelo.velocidadeY;

    if (caramelo.y >= chaoY - caramelo.altura) {
        caramelo.y = chaoY - caramelo.altura;
        caramelo.velocidadeY = 0;
        caramelo.noChao = true;
    }

    if (caramelo.noChao) {
        sprite.contadorFrames++;

        if (sprite.contadorFrames >= sprite.velocidadeAnimacao) {
            sprite.quadroAtual = (sprite.quadroAtual + 1) % sprite.totalQuadros;
            sprite.contadorFrames = 0;
        }
    } else {
        sprite.quadroAtual = 1;
    }

    carroSprite.contadorFrames++;
    if (carroSprite.contadorFrames >= carroSprite.velocidadeAnimacao) {
        carroSprite.quadroAtual = (carroSprite.quadroAtual + 1) % carroSprite.totalQuadros;
        carroSprite.contadorFrames = 0;
    }

    motoSprite.contadorFrames++;
    if (motoSprite.contadorFrames >= motoSprite.velocidadeAnimacao) {
        motoSprite.quadroAtual = (motoSprite.quadroAtual + 1) % motoSprite.totalQuadros;
        motoSprite.contadorFrames = 0;
    }

    chinelaSprite.contadorFrames++;
    if (chinelaSprite.contadorFrames >= chinelaSprite.velocidadeAnimacao) {
        chinelaSprite.quadroAtual = (chinelaSprite.quadroAtual + 1) % chinelaSprite.totalQuadros;
        chinelaSprite.contadorFrames = 0;
    }

    //Controlando o tempo para criar o próximo obstáculo (carro, moto ou chinela)
    tempoProximoObstaculo--;
    if (tempoProximoObstaculo <= 0) {
        if (!spawnOcupado()) {
            criarProximoObstaculo();
            tempoProximoObstaculo = sortearTempoObstaculo();
        } else {
            tempoProximoObstaculo = 20;
        }
    }

    //Controlando o tempo para criar os ossos coletáveis
    tempoProximoOsso--;
    if (tempoProximoOsso <= 0) {
        criarOsso();
        tempoProximoOsso = sortearTempoOsso();
    }

    //Movendo cada osso e verificando se o caramelo coletou
    for (let i = ossosNoMapa.length - 1; i >= 0; i--) {
        const osso = ossosNoMapa[i];
        osso.x -= osso.velocidade * acelerar;

        if (verificarColisaoOsso(caramelo, osso)) {
            totalOssos++;
            localStorage.setItem('ossosCaramelo', totalOssos);
            ossosNoMapa.splice(i, 1);
            continue;
        }

        if (osso.x + osso.largura < 0) {
            ossosNoMapa.splice(i, 1);
        }
    }

    //Movendo cada carro e verificando colisão e pontuação ao passar
    for (let i = carros.length - 1; i >= 0; i--) {
        const carro = carros[i];
        carro.x -= carro.velocidade * acelerar;

        if (!carro.pontuou && carro.x + carro.largura < caramelo.x) {
            carro.pontuou = true;
            pontos += 10;
            atualizarRecorde();
        }

        if (verificarColisao(caramelo, carro)) {
            atualizarRecorde();
            gameOver = true;
            break;
        }

        if (carro.x + carro.largura < 0) {
            carros.splice(i, 1);
        }
    }

    //Movendo cada moto e verificando colisão e pontuação ao passar
    for (let i = motos.length - 1; i >= 0; i--) {
        const moto = motos[i];
        moto.x -= moto.velocidade * acelerar;

        if (!moto.pontuou && moto.x + moto.largura < caramelo.x) {
            moto.pontuou = true;
            pontos += 15;
            atualizarRecorde();
        }

        if (verificarColisao(caramelo, moto)) {
            atualizarRecorde();
            gameOver = true;
            break;
        }

        if (moto.x + moto.largura < 0) {
            motos.splice(i, 1);
        }
    }

    //Movendo cada chinela e verificando colisão e pontuação ao passar
    for (let i = chinelas.length - 1; i >= 0; i--) {
        const chinela = chinelas[i];
        chinela.x -= chinela.velocidade * acelerar;

        if (!chinela.pontuou && chinela.x + chinela.largura < caramelo.x) {
            chinela.pontuou = true;
            pontos += 20;
            atualizarRecorde();
        }

        if (verificarColisao(caramelo, chinela)) {
            atualizarRecorde();
            gameOver = true;
            break;
        }

        if (chinela.x + chinela.largura < 0) {
            chinelas.splice(i, 1);
        }
    }
}

//Função que escreve um texto branco com contorno preto (igual a pontuação)
function escreverTexto(texto, x, y, tamanho, corInterna = '#ffffff') {
    ctx.font = `bold ${tamanho}px Arial`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round'; //Sem isso o contorno fica com pontas (o M ficava com "chifres")
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = corInterna;
    ctx.strokeText(texto, x, y);
    ctx.fillText(texto, x, y);
}

//Função que desenha um botão amarelo parecido com o REINICIAR (afunda quando clica)
function desenharBotao(botao, corFundo = '#ffc21a', corSombra = '#9a5300') {
    const afundou = botaoApertado === botao ? 4 : 0;

    ctx.fillStyle = corSombra;
    ctx.beginPath();
    ctx.roundRect(botao.x, botao.y + 4, botao.largura, botao.altura, 10);
    ctx.fill();

    ctx.fillStyle = corFundo;
    ctx.strokeStyle = '#3a1d06';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(botao.x, botao.y + afundou, botao.largura, botao.altura, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3a1d06';
    ctx.fillText(botao.texto, botao.x + botao.largura / 2, botao.y + afundou + botao.altura / 2 + 8);
}

//Função que desenha a tela de início
function desenharTelaInicio() {
    ctx.drawImage(logoImg, 250, 4, 300, 116);
    desenharBotao(botaoJogar);
    desenharBotao(botaoComoJogar);
    desenharBotao(botaoLoja);
}

//Função que desenha a tela de como jogar mostrando os obstáculos do jogo
function desenharTelaComoJogar() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    escreverTexto('COMO JOGAR', 400, 40, 28);
    escreverTexto('ESPAÇO, SETA PRA CIMA ou CLIQUE para pular', 400, 75, 16);

    //Primeiro quadro de cada sprite, com quanto vale pular cada um
    ctx.drawImage(carroImg, 0, 0, carroSprite.larguraQuadro, carroSprite.alturaQuadro, 180, 110, 98, 70);
    ctx.drawImage(motoImg, 0, 0, motoSprite.larguraQuadro, motoSprite.alturaQuadro, 358, 98, 85, 82);
    ctx.drawImage(chinelaImg, 0, 0, chinelaSprite.larguraQuadro, chinelaSprite.alturaQuadro, 530, 120, 58, 56);

    escreverTexto('+10', 229, 205, 20);
    escreverTexto('+15', 400, 205, 20);
    escreverTexto('+20', 559, 205, 20);
    escreverTexto('depois dos 300', 559, 225, 13);

    desenharBotao(botaoVoltar);
}

//Função que desenha a tela da loja com o preview animado das skins
function desenharTelaLoja() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    escreverTexto(`OSSOS: ${totalOssos}`, 400, 34, 24, '#ffc21a');

    const skinSelecionada = skins[indiceSkinLoja];
    escreverTexto(skinSelecionada.nome.toUpperCase(), 400, 64, 20);

    //Moldura do preview da skin
    const boxX = 335;
    const boxY = 76;
    const boxLargura = 130;
    const boxAltura = 98;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.strokeStyle = '#ffc21a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxLargura, boxAltura, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    //Desenha o preview animado mantendo a proporção original sem achatar
    if (skinSelecionada.img && skinSelecionada.img.complete && skinSelecionada.img.naturalWidth > 0) {
        const larguraQuadroPreview = skinSelecionada.larguraQuadro || (skinSelecionada.img.naturalWidth / sprite.totalQuadros);
        const recortePreviewY = skinSelecionada.recorteY || 0;
        const recortePreviewAltura = skinSelecionada.recorteAltura || skinSelecionada.img.naturalHeight;
        const recortePreviewX = sprite.quadroAtual * larguraQuadroPreview;

        const escala = Math.min((boxLargura - 18) / larguraQuadroPreview, (boxAltura - 16) / recortePreviewAltura);
        const larguraFinal = Math.round(larguraQuadroPreview * escala);
        const alturaFinal = Math.round(recortePreviewAltura * escala);
        const posX = boxX + Math.round((boxLargura - larguraFinal) / 2);
        const posY = boxY + Math.round((boxAltura - alturaFinal) / 2);

        ctx.drawImage(
            skinSelecionada.img,
            recortePreviewX, recortePreviewY, larguraQuadroPreview, recortePreviewAltura,
            posX, posY, larguraFinal, alturaFinal
        );
    }

    desenharBotao(botaoSetaEsq);
    desenharBotao(botaoSetaDir);

    if (!skinSelecionada.comprada) {
        botaoComprarEquipar.texto = `COMPRAR (${skinSelecionada.preco})`;
        if (totalOssos < skinSelecionada.preco) {
            desenharBotao(botaoComprarEquipar, '#ff6b6b', '#990000');
        } else {
            desenharBotao(botaoComprarEquipar);
        }
    } else if (skinAtual !== skinSelecionada.id) {
        botaoComprarEquipar.texto = 'EQUIPAR';
        desenharBotao(botaoComprarEquipar, '#4cd137', '#007f00');
    } else {
        escreverTexto('EQUIPADO', 400, 214, 22, '#4cd137');
    }

    desenharBotao(botaoVoltarLoja);
}

//Função que desenha o botão REINICIAR da tela de morte pulsando
function desenharBotaoReiniciar() {
    const b = botaoReiniciar;
    const escalaImagemX = telaMorteImg.naturalWidth / canvas.width;
    const escalaImagemY = telaMorteImg.naturalHeight / canvas.height;

    //Fica crescendo e diminuindo sozinho; quando clica, para e fica mais escuro
    let tamanho = 1.03 + Math.sin(Date.now() / 200) * 0.03;
    if (botaoApertado === b) tamanho = 1;

    const largura = b.largura * tamanho;
    const altura = b.altura * tamanho;
    const x = b.x - (largura - b.largura) / 2;
    const y = b.y - (altura - b.altura) / 2;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, largura - 4, altura - 4, 14);
    ctx.clip();
    if (botaoApertado === b) ctx.filter = 'brightness(0.8)';
    ctx.drawImage(
        telaMorteImg,
        b.x * escalaImagemX, b.y * escalaImagemY, b.largura * escalaImagemX, b.altura * escalaImagemY,
        x, y, largura, altura
    );
    ctx.restore();
}

//Função que desenha tudo na tela
function desenhar() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(fundoImg, fundo.x, 0, fundo.largura, fundo.altura);
    ctx.drawImage(fundoImg, fundo.x + fundo.largura, 0, fundo.largura, fundo.altura);

    const recorteX = sprite.quadroAtual * sprite.larguraQuadro;

    ctx.drawImage(
        carameloImg,
        recorteX, sprite.recorteY, sprite.larguraQuadro, sprite.recorteAltura,
        caramelo.x, caramelo.y, caramelo.largura, caramelo.altura
    );

    if (telaAtual === 'inicio') {
        desenharTelaInicio();
        return;
    }

    if (telaAtual === 'comoJogar') {
        desenharTelaComoJogar();
        return;
    }

    if (telaAtual === 'loja') {
        desenharTelaLoja();
        return;
    }

    for (let i = 0; i < ossosNoMapa.length; i++) {
        const osso = ossosNoMapa[i];
        ctx.drawImage(ossoImg, osso.x, osso.y, osso.largura, osso.altura);
    }

    const recorteCarroX = carroSprite.quadroAtual * carroSprite.larguraQuadro;

    for (let i = 0; i < carros.length; i++) {
        const carro = carros[i];
        ctx.drawImage(
            carroImg,
            recorteCarroX, 0, carroSprite.larguraQuadro, carroSprite.alturaQuadro,
            carro.x, carro.y, carro.largura, carro.altura
        );
    }

    const recorteMotoX = motoSprite.quadroAtual * motoSprite.larguraQuadro;

    for (let i = 0; i < motos.length; i++) {
        const moto = motos[i];
        ctx.drawImage(
            motoImg,
            recorteMotoX, 0, motoSprite.larguraQuadro, motoSprite.alturaQuadro,
            moto.x, moto.y, moto.largura, moto.altura
        );
    }

    const recorteChinelaX = chinelaSprite.quadroAtual * chinelaSprite.larguraQuadro;

    for (let i = 0; i < chinelas.length; i++) {
        const chinela = chinelas[i];
        ctx.drawImage(
            chinelaImg,
            recorteChinelaX, 0, chinelaSprite.larguraQuadro, chinelaSprite.alturaQuadro,
            chinela.x, chinela.y, chinela.largura, chinela.altura
        );
    }

    desenharPontuacao();

    if (gameOver) {
        ctx.drawImage(telaMorteImg, 0, 0, canvas.width, canvas.height);
        desenharBotaoReiniciar();
    }
}

//Fazendo o loop principal do jogo, que roda o tempo todo
function gameLoop() {
    atualizar();
    desenhar();
    requestAnimationFrame(gameLoop);
}

//Quantidade de imagens carregadas
let imagensCarregadas = 0;
let jogoIniciado = false;

//Atualiza as dimensões de recorte sempre que a skin do caramelo carregar
carameloImg.onload = function () {
    const ativa = skins.find((s) => s.id === skinAtual);
    if (ativa && ativa.recorteAltura) {
        aplicarRecorteSkinAtiva(ativa);
    } else if (carameloImg.naturalWidth > 0) {
        sprite.larguraQuadro = carameloImg.naturalWidth / sprite.totalQuadros;
        sprite.alturaQuadro = carameloImg.naturalHeight;
        sprite.recorteY = 0;
        sprite.recorteAltura = carameloImg.naturalHeight;
    }
    verificarCarregamento();
};

//Função que inicia o loop principal do jogo logo após carregar as 8 imagens
function verificarCarregamento() {
    if (jogoIniciado) return;

    motoSprite.larguraQuadro = motoImg.naturalWidth / motoSprite.totalQuadros;
    motoSprite.alturaQuadro = motoImg.naturalHeight;

    chinelaSprite.larguraQuadro = chinelaImg.naturalWidth / chinelaSprite.totalQuadros;
    chinelaSprite.alturaQuadro = chinelaImg.naturalHeight;

    imagensCarregadas++;

    //SE a quantidade de imagens carregas for igual a quantidade de imagens, começa
    if (imagensCarregadas === 8) {
        jogoIniciado = true;
        gameLoop();
    }
}

fundoImg.onload = verificarCarregamento;
carroImg.onload = verificarCarregamento;
motoImg.onload = verificarCarregamento;
chinelaImg.onload = verificarCarregamento;
telaMorteImg.onload = verificarCarregamento;
logoImg.onload = verificarCarregamento;
ossoImg.onload = verificarCarregamento;