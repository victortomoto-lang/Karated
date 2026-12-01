const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Placar geral da partida
let pontosP1 = 0;
let pontosP2 = 0;

let partidaFinalizada = false;
let roundFinalizado = false;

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
    jump: 8,
    punch: 7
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
    ctx.fillRect(50, 25, 350, 20);

    //barra de vida do player 1
    ctx.fillStyle = "#00aaff";
    ctx.fillRect(50, 25, 350 * (p1.health / 100), 20);

    ctx.fillStyle = "#555";
    ctx.fillRect(500, 25, 350, 20);

    //barra de vida do palyer 2
    ctx.fillStyle = "#ff3333";
    ctx.fillRect(500, 25, 350 * (p2.health / 100), 20);

    ctx.fillStyle = "white";
    ctx.font = "20px Comic Sans";

    ctx.fillText("Player 1", 50, 18);
    ctx.fillText("Player 2", 750, 18);

}

//marca a pontuação
function drawScore() {

    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        pontosP1 + "  X  " + pontosP2, canvas.width / 2, 75);

    ctx.font = "14px Arial";

    ctx.fillText("ROUNDS", canvas.width / 2, 95);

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

        this.defending = false;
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
        this.animationSpeed = 22;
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
        this.attackTimer = 15;
        this.attackCooldown = 30;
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

        //movimento de defesa
        this.defending = !!butao[this.controls.defend];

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
            this.velocityY = -8;
            this.jumpLocked = true;
        }

        //gravidade após o pulo
        this.velocityY += 0.2;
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
        this.animationTimer++;

        this.updateAnimation();
    }

    //escolhe a animação da ação realiazada
    updateAnimation() {

        //animação ociosa
        let newAnimation = "idle";

        //animação de ataque
        if (this.attackTimer > 0) {
            newAnimation = this.attackType;
        }

        //animação de defesa
        else if (this.defending) {
            newAnimation = "defend";
        }

        //animação de pulo
        else if (this.y + this.height < ground) {
            newAnimation = "jump";
        }

        //animação de caminhada 
        else if (
            butao[this.controls.left] ||
            butao[this.controls.right]
        ) {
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

        //define os alcances dos ataques 
        let range = this.attackType === "punch" ? 5 : 10;

        let attackLeft;
        let attackRight;

        //altera a area para direção dos ataques 
        if (this.facing === 1) {

            attackLeft = this.x + this.width;
            attackRight = attackLeft + range;

        } else {

            attackRight = this.x;
            attackLeft = attackRight - range;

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

            //dano dos ataques
            let damage = this.attackType === "punch" ? 10 : 8;

            //mitigação dos danos com a defesa ativa
            if (opponent.defending) {

                //anulação do dano do soco
                if (this.attackType === "punch") {
                    damage = 0;
                }

                //redução do dano do chute de 80%
                if (this.attackType === "kick") {
                    damage *= 0.2;
                }
            }

            //reduz a vida atual
            opponent.health -= damage;

            opponent.health = Math.max(0, opponent.health);

            this.hitThisAttack = true;


        }


    }

    //desenha o personagem na tela 
    draw() {

        if (this.sprite.complete && this.sprite.naturalWidth > 0) {

            ctx.save();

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

    //fim do round
    if (p1.health <= 0 || p2.health <= 0) {

        roundFinalizado = true;

        for (let tecla in butao) {
            butao[tecla] = false;
        }

        if (p1.health <= 0) {
            //vitoria do player2
            pontosP2++;
        } else {
            //vitoria do player1
            pontosP1++;
        }
        if (pontosP1 >= 2 || pontosP2 >= 2) {

            partidaFinalizada = true;

            //fim da partida 
            return true;

        }



        setTimeout(() => {
            reset();
            roundFinalizado = false;
        }, 200);

        return true;
    }

    return false;
}

//atualiza os elementos a todo momento 
function loop() {

    drawArena();

    p1.update(p2);
    p2.update(p1);

    p1.draw();
    p2.draw();

    drawHealth();

    drawScore();

    if (partidaFinalizada) {

        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.font = "bold 40px Arial";

        if (pontosP1 >= 2) {
            ctx.fillText("PLAYER 1 VENCEU!", canvas.width / 2, 200);
        } else {
            ctx.fillText("PLAYER 2 VENCEU!", canvas.width / 2, 200);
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

    p1.defending = false;
    p2.defending = false;

    p1.attackType = "";
    p2.attackType = "";

    p1.jumpLocked = false;
    p2.jumpLocked = false;

}

//resete com o botão reiniciar partida
function reiniciarPartida() {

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

    p1.defending = false;
    p2.defending = false;

    p1.attackType = "";
    p2.attackType = "";

    p1.jumpLocked = false;
    p2.jumpLocked = false;

    pontosP1 = 0;
    pontosP2 = 0;

    partidaFinalizada = false;
    roundFinalizado = false;

    reset();

    for (let tecla in butao) {
        butao[tecla] = false;
    }
}



loop();
