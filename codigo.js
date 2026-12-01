const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Placar geral da partida
let pontosP1 = 0;
let pontosP2 = 0;
let roundNumber = 1;
let roundMessage = "";
let roundTimeout = null;

let partidaFinalizada = false;
let roundFinalizado = false;

const GRAVIDADE = 0.45;
const FORCA_DO_PULO = -10;
const ENERGIA_MAXIMA_DEFESA = 100;
const STORAGE_KEY = "karated-vitorias-v1";
const GOLPES = {
    punch: { alcance: 24, dano: 8, recarga: 44, duracao: 40, impactoApos: 24 },
    kick: { alcance: 36, dano: 14, recarga: 56, duracao: 48, impactoApos: 24 }
};

function carregarVitorias() {
    try {
        const salvas = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        return {
            p1: Number.isFinite(salvas.p1) ? Math.max(0, salvas.p1) : 0,
            p2: Number.isFinite(salvas.p2) ? Math.max(0, salvas.p2) : 0
        };
    } catch {
        return { p1: 0, p2: 0 };
    }
}

let vitoriasAcumuladas = carregarVitorias();

function atualizarPlacarHistorico() {
    document.getElementById("total-vitorias-p1").textContent = vitoriasAcumuladas.p1;
    document.getElementById("total-vitorias-p2").textContent = vitoriasAcumuladas.p2;
}

function registrarVitoria(jogador) {
    vitoriasAcumuladas[jogador]++;
    atualizarPlacarHistorico();

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(vitoriasAcumuladas));
    } catch {
        // O placar da sessão continua funcionando se o navegador bloquear o armazenamento.
    }
}

atualizarPlacarHistorico();

// cria os dois jogadores
const sprites = {
    player1: new Image(),
    player2: new Image()
};

//cria a arena no fundo
const background = new Image();

// os sprite sheets dos personagens e da arena, antes era dois retangulo...
sprites.player1.src = "sprites/oi.png";
sprites.player2.src = "sprites/oi-Copia.png";
background.src = "sprites/arena.webp";

// serve para falar qual linha do sprite sheet faz cada ação do boneco
const animacoes = {
    idle: 0,
    walk: 3,
    kick: 4,
    defend: 5,
    jump: 2,
    punch: 7,
    hurt: 8,
    knockout: 9
};

// altura do chão da arena 
const ground = 370;

// desenha a arena  
function drawArena() {

    if (background.complete && background.naturalWidth > 0) {

        ctx.drawImage(
            background,
            0, 0,
            canvas.width,
            canvas.height
        );

    }

}

//desenha a barra de vida dos players
function drawHealth() {

    ctx.fillStyle = "#555";
    ctx.fillRect(50, 23, 350, 16);

    //barra de vida do player 1
    ctx.fillStyle = "#00aaff";
    ctx.fillRect(50, 23, 350 * (p1.health / 100), 16);

    ctx.fillStyle = "#555";
    ctx.fillRect(500, 23, 350, 16);

    //barra de vida do palyer 2
    ctx.fillStyle = "#ff3333";
    ctx.fillRect(500, 23, 350 * (p2.health / 100), 16);

    ctx.fillStyle = "white";
    ctx.font = "20px Comic Sans";

    ctx.fillText("Player 1", 50, 18);
    ctx.fillText("Player 2", 750, 18);

    // Energia de defesa: esvazia ao segurar e recarrega ao soltar.
    ctx.fillStyle = "#393943";
    ctx.fillRect(50, 57, 260, 6);
    ctx.fillRect(590, 57, 260, 6);
    ctx.fillStyle = "#58c7ff";
    ctx.fillRect(50, 57, 260 * (p1.guardEnergy / ENERGIA_MAXIMA_DEFESA), 6);
    ctx.fillStyle = "#ff6969";
    ctx.fillRect(590, 57, 260 * (p2.guardEnergy / ENERGIA_MAXIMA_DEFESA), 6);

    ctx.font = "10px Arial";
    ctx.fillStyle = "white";
    ctx.fillText("GUARDA", 50, 52);
    ctx.textAlign = "right";
    ctx.fillText("GUARDA", 850, 52);
    ctx.textAlign = "left";

}

//marca a pontuação
function drawScore() {

    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        pontosP1 + "  X  " + pontosP2, canvas.width / 2, 82);

    ctx.font = "14px Arial";

    ctx.fillText(`ROUND ${roundNumber} · MELHOR DE 3`, canvas.width / 2, 101);

    ctx.textAlign = "left";
}

// serve para ver quais teclas estão sendo pressionadas
const butao = {};
const teclasDoJogo = new Set([
    "a", "d", "w", "f", "g", "s",
    "arrowleft", "arrowright", "arrowup", "arrowdown", "k", "l"
]);

// detecta quando uma tecla é pressionada
window.addEventListener("keydown", e => {
    const tecla = e.key.toLowerCase();

    // As setas controlam o jogador 2; não devem rolar a página.
    if (teclasDoJogo.has(tecla)) {
        e.preventDefault();
    }

    if (partidaFinalizada || roundFinalizado) {
        return;
    }
    butao[tecla] = true;
});

//detecta quando a tecla é solta
window.addEventListener("keyup", e => {
    const tecla = e.key.toLowerCase();

    if (teclasDoJogo.has(tecla)) {
        e.preventDefault();
    }

    butao[tecla] = false;
});

// Evita que uma tecla fique presa caso a janela perca o foco durante a luta.
window.addEventListener("blur", () => {
    for (const tecla in butao) {
        butao[tecla] = false;
    }
});

//classe que cria e controla os lutadores
class Luyador {

    //construtor da classe luyador
    constructor(x, color, controls, sprite) {

        this.health = 100;
        this.attackCooldown = 0;
        this.attackTimer = 0;
        this.attackType = "";
        this.hitThisAttack = false;
        this.hitTimer = 0;

        this.defending = false;
        this.guardEnergy = ENERGIA_MAXIMA_DEFESA;
        this.facing = 1;

        this.x = x;
        this.y = ground - 100;

        this.velocityY = 0;
        this.jumpLocked = false;

        this.width = 55;
        this.height = 100;

        this.color = color;

        this.sprite = sprite;

        this.columns = 7;
        this.rows = 10;

        //são responsaveis pelos controles das animações dos sprites sheets
        this.animationFrame = 3;
        this.animationTimer = 0;
        this.animationSpeed = 8;
        this.animationRow = 0;
        this.animationName = "idle";
        this.frameWidth = this.sprite.width / this.columns;
        this.frameHeight = this.sprite.height / this.rows;
        this.frameWidth = 893 / this.columns;
        this.frameHeight = 979 / this.rows;

        this.speed = 2;

        this.controls = controls;

    }

    //utiizado para iniciar um ataque
    attack(type) {

        if (this.attackCooldown > 0 || this.defending) {
            return;
        }

        this.attackType = type;
        this.attackTimer = GOLPES[type].duracao;
        this.attackCooldown = GOLPES[type].recarga;
        this.hitThisAttack = false;

    }

    //atualiza os estados dos players
    update(opponent) {

        //movimento da esquerda
        if (butao[this.controls.left]) {
            this.x -= this.speed;
        }

        //movimento da direita
        if (butao[this.controls.right]) {
            this.x += this.speed;
        }

        // A defesa tem energia limitada e só recarrega quando o botão é solto.
        const querDefender = !!butao[this.controls.defend];
        this.defending = querDefender && this.guardEnergy > 0;
        if (this.defending) {
            this.guardEnergy = Math.max(0, this.guardEnergy - 0.8);
        } else if (!querDefender) {
            this.guardEnergy = Math.min(ENERGIA_MAXIMA_DEFESA, this.guardEnergy + 0.55);
        }

        //faz o personagem sempreficar de frente para o adversário
        if (opponent.x > this.x) {
            this.facing = 1;
        } else {
            this.facing = -1;
        }

        //define um limite para arena
        this.x = Math.max(
            0,
            Math.min(canvas.width - this.width, this.x)
        );

        //movimento de soco
        if (butao[this.controls.punch]) {
            this.attack("punch");
        }

        //movimento de chute
        if (butao[this.controls.kick]) {
            this.attack("kick");
        }

        //verifica se o golpe acertou o adversário
        this.checkHit(opponent);

        //comando para realizaz um pulo 

        if (!butao[this.controls.jump]) {
            this.jumpLocked = false;
        }

        if (
            butao[this.controls.jump] &&
            this.y + this.height >= ground &&
            !this.jumpLocked
        ) {

            //gravidade do pulo
            this.velocityY = FORCA_DO_PULO;
            this.jumpLocked = true;
        }

        //gravidade após o pulo
        this.velocityY += GRAVIDADE;
        this.y += this.velocityY;


        if (this.y + this.height >= ground) {

            //impede que o personagem atravesse o chão
            this.y = ground - this.height;
            this.velocityY = 0;

        }

        //a recarga do cooldown dos ataques
        if (this.attackCooldown > 0) {
            this.attackCooldown--;
        }
        if (this.attackTimer > 0) {
            this.attackTimer--;
        }
        if (this.hitTimer > 0) {
            this.hitTimer--;
        }
        this.updateAnimation();
    }

    //escolhe a animação da ação realiazada
    updateAnimation() {

        //Reação de impacto antes da animação da ação atual.
        let newAnimation = this.hitTimer > 0 ? "hurt" : "idle";

        //animação de ataque
        if (this.hitTimer <= 0 && this.attackTimer > 0) {
            newAnimation = this.attackType;
        }

        //animação de defesa
        else if (this.hitTimer <= 0 && this.defending) {
            newAnimation = "defend";
        }

        //animação de pulo
        else if (this.hitTimer <= 0 && this.y + this.height < ground) {
            newAnimation = "jump";
        }

        //animação de caminhada 
        else if (this.hitTimer <= 0 && (
            butao[this.controls.left] ||
            butao[this.controls.right]
        )) {
            newAnimation = "walk";
        }

        //verivica a troca de animação 
        if (newAnimation !== this.animationName) {

            //resete par anova animação
            this.animationName = newAnimation;
            this.animationFrame = 0;
            this.animationTimer = 0;

        }
        //loop da animação 
        this.animationRow = animacoes[newAnimation];

        this.animationTimer++;

        if (this.animationTimer >= this.animationSpeed) {

            this.animationTimer = 0;
            this.animationFrame++;

            if (this.animationFrame >= this.columns) {
                this.animationFrame = 0;
            }

        }

    }

    //verifica se os ataques acertaram
    checkHit(opponent) {

        if (this.attackTimer <= 0 || this.hitThisAttack) {
            return;
        }

        const golpe = GOLPES[this.attackType];
        const tempoParaImpacto = golpe.duracao - golpe.impactoApos;
        if (this.attackTimer > tempoParaImpacto) {
            return;
        }

        let attackLeft;
        let attackRight;

        //altera a area para direção dos ataques 
        if (this.facing === 1) {

            attackLeft = this.x + this.width;
            attackRight = attackLeft + golpe.alcance;

        } else {

            attackRight = this.x;
            attackLeft = attackRight - golpe.alcance;

        }

        //colisão horizontal
        let horizontalHit =
            attackLeft < opponent.x + opponent.width &&
            attackRight > opponent.x;

        //colisão vertical
        let verticalHit =
            this.y < opponent.y + opponent.height &&
            this.y + this.height > opponent.y;

        //colisão para calcular o dano
        if (horizontalHit && verticalHit) {

            const opponentDefending = opponent.guardEnergy > 0 && (
                opponent.defending || butao[opponent.controls.defend]
            );
            let damage = golpe.dano;

            // Lê a tecla diretamente para o bloqueio valer já no primeiro frame.
            if (opponentDefending) {
                damage = Math.max(1, Math.round(damage * 0.2));
            }

            //reduz a vida atual
            opponent.health -= damage;

            opponent.health = Math.max(0, opponent.health);
            if (!opponentDefending) {
                opponent.hitTimer = 14;
            }

            this.hitThisAttack = true;


        }


    }

    //desenha o personagem na tela 
    draw() {

        if (this.sprite.complete && this.sprite.naturalWidth > 0) {

            ctx.save();
            ctx.imageSmoothingEnabled = false;

            ctx.translate(
                this.x + this.width / 2,
                this.y
            );

            // inverte horizontalmente os personagens para que eles sempre fiquem de frente um para o outro
            if (this.facing === -1) {
                ctx.scale(-1, 1);
            }

            //desenha o frame atual 
            ctx.drawImage(
                this.sprite,

                this.animationFrame * this.frameWidth,
                this.animationRow * this.frameHeight,

                //posição e tamanho do personagem
                this.frameWidth,
                this.frameHeight,

                -42.5,
                0,
                85,
                100
            );

            ctx.restore();

        }



    }

}

let p1 = new Luyador(180, "#00aaff", {
    left: "a",
    right: "d",
    jump: "w",
    punch: "f",
    kick: "g",
    defend: "s"

}, sprites.player1);

let p2 = new Luyador(665, "#ff3333", {
    left: "arrowleft",
    right: "arrowright",
    jump: "arrowup",
    punch: "k",
    kick: "l",
    defend: "arrowdown"

}, sprites.player2);

//fim da partida e do round
function verificarFimDeJogo() {

    if (roundFinalizado || partidaFinalizada) {
        return true;
    }

    const jogador1FoiNocauteado = p1.health <= 0;
    const jogador2FoiNocauteado = p2.health <= 0;
    if (!jogador1FoiNocauteado && !jogador2FoiNocauteado) return false;

    roundFinalizado = true;
    for (const tecla in butao) butao[tecla] = false;

    // Um nocaute duplo empata o round e não soma ponto.
    if (jogador1FoiNocauteado && jogador2FoiNocauteado) {
        marcarNocaute(p1);
        marcarNocaute(p2);
        roundMessage = "NOCAUTE DUPLO · ROUND EMPATADO";
        roundTimeout = setTimeout(() => {
            reset();
            roundFinalizado = false;
            roundMessage = "";
            roundTimeout = null;
        }, 1200);
        return true;
    }

    const vencedor = jogador1FoiNocauteado ? 2 : 1;
    marcarNocaute(jogador1FoiNocauteado ? p1 : p2);
    if (vencedor === 1) pontosP1++;
    else pontosP2++;

    const partidaVencida = pontosP1 >= 2 || pontosP2 >= 2;
    roundMessage = `JOGADOR ${vencedor} VENCEU O ROUND`;
    if (partidaVencida) {
        partidaFinalizada = true;
        roundMessage = `JOGADOR ${vencedor} VENCEU A LUTA!`;
        registrarVitoria(vencedor === 1 ? "p1" : "p2");
        return true;
    }

    roundTimeout = setTimeout(() => {
        roundNumber++;
        reset();
        roundFinalizado = false;
        roundMessage = "";
        roundTimeout = null;
    }, 1200);
    return true;
}

function marcarNocaute(jogador) {
    jogador.animationName = "knockout";
    jogador.animationRow = animacoes.knockout;
    jogador.animationFrame = 6;
}

//atualiza os elementos a todo momento 
function loop() {

    drawArena();

    if (!partidaFinalizada && !roundFinalizado) {
        p1.update(p2);
        p2.update(p1);
    }

    p1.draw();
    p2.draw();

    drawHealth();

    drawScore();

    if (partidaFinalizada || roundFinalizado) {

        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.font = "bold 40px Arial";

        ctx.fillText(roundMessage, canvas.width / 2, 200);

        if (partidaFinalizada) {
            ctx.font = "18px Arial";
            ctx.fillText("Clique em Reiniciar Luta para jogar de novo", canvas.width / 2, 235);
        }

        ctx.textAlign = "left";
    }

    if (verificarFimDeJogo()) {
        requestAnimationFrame(loop);
        return;
    }

    requestAnimationFrame(loop);

}

//reseta os personagens para suas posições e status originais entre os rounds
function reset() {

    p1.health = 100;
    p2.health = 100;

    p1.x = 180;
    p2.x = 665;

    p1.y = ground - p1.height;
    p2.y = ground - p2.height;

    p1.velocityY = 0;
    p2.velocityY = 0;

    p1.attackCooldown = 0;
    p2.attackCooldown = 0;

    p1.attackTimer = 0;
    p2.attackTimer = 0;

    p1.hitThisAttack = false;
    p2.hitThisAttack = false;
    p1.hitTimer = 0;
    p2.hitTimer = 0;

    p1.defending = false;
    p2.defending = false;

    p1.attackType = "";
    p2.attackType = "";

    p1.guardEnergy = ENERGIA_MAXIMA_DEFESA;
    p2.guardEnergy = ENERGIA_MAXIMA_DEFESA;

    for (const jogador of [p1, p2]) {
        jogador.animationName = "idle";
        jogador.animationRow = animacoes.idle;
        jogador.animationFrame = 0;
        jogador.animationTimer = 0;
    }

    p1.jumpLocked = false;
    p2.jumpLocked = false;

}

//resete com o botão reiniciar partida
function reiniciarPartida() {
    if (roundTimeout) {
        clearTimeout(roundTimeout);
        roundTimeout = null;
    }

    pontosP1 = 0;
    pontosP2 = 0;
    roundNumber = 1;
    roundMessage = "";

    partidaFinalizada = false;
    roundFinalizado = false;

    reset();

    for (let tecla in butao) {
        butao[tecla] = false;
    }
}



loop();
