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
    y: chaoY - 60,
    largura: 70,
    altura: 60,
    velocidadeY: 0,
    gravidade: 0.8,
    forcaPulo: -15,
    noChao: true
};

//Tela atual: 'inicio', 'comoJogar' ou 'jogando'
let telaAtual = 'inicio';

//Estado de game over
let gameOver = false;

//Botões da tela de início e da tela de como jogar
const botaoJogar = { x: 300, y: 145, largura: 200, altura: 46, texto: 'JOGAR' };
const botaoComoJogar = { x: 300, y: 205, largura: 200, altura: 40, texto: 'COMO JOGAR' };
const botaoVoltar = { x: 330, y: 246, largura: 140, altura: 38, texto: 'VOLTAR' };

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

//Função que reinicia o jogo inteiro quando clica no botão REINICIAR[cite: 2]
function reiniciarJogo() {
    gameOver = false;
    atualizarRecorde();
    pontos = 0;
    contadorPontos = 0;
    ultimoTipoObstaculo = null;

    carros = [];
    motos = [];
    chinelas = [];
    tempoProximoObstaculo = sortearTempoObstaculo();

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
    } else if (telaAtual === 'comoJogar') {
        if (clicouNoBotao(x, y, botaoVoltar)) apertarBotao(botaoVoltar, () => telaAtual = 'inicio');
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

    if (telaAtual === 'comoJogar') {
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

//Função que desenha os pontos e o recorde no canto superior direito
function desenharPontuacao() {
    ctx.save();
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;

    const textoPontos = `PONTOS: ${pontos}`;
    const textoRecorde = `RECORDE: ${recorde}`;

    ctx.strokeText(textoPontos, canvas.width - 20, 32);
    ctx.fillText(textoPontos, canvas.width - 20, 32);

    ctx.font = 'bold 16px Arial';
    ctx.strokeText(textoRecorde, canvas.width - 20, 56);
    ctx.fillText(textoRecorde, canvas.width - 20, 56);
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
function escreverTexto(texto, x, y, tamanho) {
    ctx.font = `bold ${tamanho}px Arial`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round'; //Sem isso o contorno fica com pontas (o M ficava com "chifres")
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = '#ffffff';
    ctx.strokeText(texto, x, y);
    ctx.fillText(texto, x, y);
}

//Função que desenha um botão amarelo parecido com o REINICIAR (afunda quando clica)
function desenharBotao(botao) {
    const afundou = botaoApertado === botao ? 4 : 0;

    ctx.fillStyle = '#9a5300';
    ctx.beginPath();
    ctx.roundRect(botao.x, botao.y + 4, botao.largura, botao.altura, 10);
    ctx.fill();

    ctx.fillStyle = '#ffc21a';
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
    ctx.drawImage(logoImg, 250, 6, 300, 124);
    desenharBotao(botaoJogar);
    desenharBotao(botaoComoJogar);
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
        recorteX, 0, sprite.larguraQuadro, sprite.alturaQuadro,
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
        ctx.drawImage(telaMorteImg, 0, 0, canvas.width, canvas.height); //[cite: 2]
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

//Função que inicia o loop principal do jogo logo após carregar as 7 imagens
function verificarCarregamento() {
    motoSprite.larguraQuadro = motoImg.naturalWidth / motoSprite.totalQuadros;
    motoSprite.alturaQuadro = motoImg.naturalHeight;

    chinelaSprite.larguraQuadro = chinelaImg.naturalWidth / chinelaSprite.totalQuadros;
    chinelaSprite.alturaQuadro = chinelaImg.naturalHeight;

    imagensCarregadas++;

    //SE a quantidade de imagens carregas for igual a quantidade de imagens, começa
    if (imagensCarregadas === 7) {
        gameLoop();
    }
}

carameloImg.onload = verificarCarregamento;
fundoImg.onload = verificarCarregamento;
carroImg.onload = verificarCarregamento;
motoImg.onload = verificarCarregamento;
chinelaImg.onload = verificarCarregamento;
telaMorteImg.onload = verificarCarregamento;
logoImg.onload = verificarCarregamento;