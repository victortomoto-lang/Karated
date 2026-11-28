const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const sprites = {
    player1: new Image(),
    player2: new Image()
};

sprites.player1.src = "sprites/oi-Copia.png";
sprites.player2.src = "sprites/oi.png";

const animacoes = {
    parado: 0,
    andar: 3,
    chute: 4,
    defender: 5,
    pular: 8,
    socar: 7
};

const ground = 370;

function drawArena() {

    ctx.fillStyle = "#252535";
    ctx.fillRect(0, 0, 900, 450);

    ctx.fillStyle = "#444";
    ctx.fillRect(0, 280, 900, 90);

    ctx.fillStyle = "#777";
    ctx.fillRect(0, ground, 900, 80);

}


function drawHealth() {

    ctx.fillStyle = "#555";
    ctx.fillRect(50, 25, 350, 20);

    ctx.fillStyle = "#00aaff";
    ctx.fillRect(50, 25, 350 * (p1.health / 100), 20);

    ctx.fillStyle = "#555";
    ctx.fillRect(500, 25, 350, 20);

    ctx.fillStyle = "#ff3333";
    ctx.fillRect(500, 25, 350 * (p2.health / 100), 20);

    ctx.fillStyle = "white";
    ctx.font = "16px Comic Sans";

    ctx.fillText("Player 1", 50, 18);
    ctx.fillText("Player 2", 750, 18);

}

const butao = {};

window.addEventListener("keydown", e => {
    butao[e.key.toLowerCase()] = true;
});

window.addEventListener("keyup", e => {
    butao[e.key.toLowerCase()] = false;
});

class Luyador {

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
        
        this.animationFrame = 0;
        this.animationTimer = 0;

        this.frameWidth = 893 / 7;
        this.frameHeight = 979 / 10;

        this.speed = 5;

        this.controls = controls;

    }

    attack(type) {

        if (this.attackCooldown > 0 || this.defending) {
            return;
        }

        this.attackType = type;
        this.attackTimer = 15;
        this.attackCooldown = 30;
        this.hitThisAttack = false;

    }


    update(opponent) {

        if (butao[this.controls.left]) {
            this.x -= this.speed;
        }

        if (butao[this.controls.right]) {
            this.x += this.speed;
        }

        this.defending = !!butao[this.controls.defend];

        if (opponent.x > this.x) {
            this.facing = 1;
        } else {
            this.facing = -1;
        }

        this.x = Math.max(
            0,
            Math.min(canvas.width - this.width, this.x)
        );

        if (butao[this.controls.punch]) {
            this.attack("punch");
        }

        if (butao[this.controls.kick]) {
            this.attack("kick");
        }

        this.checkHit(opponent);

        if (!butao[this.controls.jump]) {
            this.jumpLocked = false;
        }

        if (
            butao[this.controls.jump] &&
            this.y + this.height >= ground &&
            !this.jumpLocked
        ) {

            this.velocityY = -14;
            this.jumpLocked = true;
        }

        this.velocityY += 0.7;
        this.y += this.velocityY;


        if (this.y + this.height >= ground) {

            this.y = ground - this.height;
            this.velocityY = 0;

        }


        if (this.attackCooldown > 0) {
            this.attackCooldown--;
        }

        if (this.attackTimer > 0) {
            this.attackTimer--;
        }
        this.animationTimer++;

        if (this.animationTimer >= 8) {
            this.animationTimer = 0;

            this.animationFrame++;

            if (this.animationFrame >= 7) {
                this.animationFrame = 0;
            }
        }
        this.updateAnimation();
    }

    updateAnimation() {

    let newAnimation = "idle";

    if (this.attackTimer > 0) {

        newAnimation = this.attackType;

    } 
    else if (this.defending) {

        newAnimation = "defend";

    }
    else if (this.y + this.height < ground) {

        newAnimation = "jump";

    }
    else if (
        butao[this.controls.left] ||
        butao[this.controls.right]
    ) {

        newAnimation = "walk";

    }
    if (newAnimation !== this.animationName) {

        this.animationName = newAnimation;
        this.animationFrame = 0;
        this.animationTimer = 0;

    }

    this.animationRow = animacoes[newAnimation];

    this.animationTimer++;

    if (this.animationTimer >= 8) {

        this.animationTimer = 0;
        this.animationFrame++;

        if (this.animationFrame >= 7) {
            this.animationFrame = 0;
        }

    }

}
    checkHit(opponent) {

        if (this.attackTimer <= 0 || this.hitThisAttack) {
            return;
        }

        let range = this.attackType === "punch" ? 45 : 65;

        let attackLeft;
        let attackRight;

        if (this.facing === 1) {

            attackLeft = this.x + this.width;
            attackRight = attackLeft + range;

        } else {

            attackRight = this.x;
            attackLeft = attackRight - range;

        }

        let horizontalHit =
            attackLeft < opponent.x + opponent.width &&
            attackRight > opponent.x;

        let verticalHit =
            this.y < opponent.y + opponent.height &&
            this.y + this.height > opponent.y;

        if (horizontalHit && verticalHit) {

            let damage = this.attackType === "punch" ? 10 : 15;

            if (opponent.defending) {
                damage *= 0.3;
            }

            opponent.health -= damage;

            opponent.health = Math.max(0, opponent.health);

            this.hitThisAttack = true;


        }


    }

    draw() {
        if (this.sprite.complete && this.sprite.naturalWidth > 0) {

            ctx.save();

            ctx.translate(this.x + this.width / 2, this.y);

            if (this.facing === -1) {
                ctx.scale(-1, 1);
            }

            ctx.drawImage(
                this.sprite,this.animationFrame * this.frameWidth,0,this.frameWidth,this.frameHeight,-42.5,0,85,100
            );

            ctx.restore();

        }
        if (this.attackTimer > 0) {

            ctx.fillStyle = this.attackType === "punch"
                ? "#ffff00"
                : "#ff8800";

            let attackWidth = this.attackType === "punch" ? 35 : 55;

            let attackX = this.facing === 1
                ? this.x + this.width
                : this.x - attackWidth;

            ctx.fillRect(
                attackX,
                this.attackType === "punch"
                    ? this.y + 30
                    : this.y + 65,
                attackWidth,
                15
            );

        }

        if (this.defending) {

            ctx.strokeStyle = "#00ff88";
            ctx.lineWidth = 4;

            ctx.strokeRect(
                this.x - 5,
                this.y - 5,
                this.width + 10,
                this.height + 10
            );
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
    punch: "1",
    kick: "2",
    defend: "arrowdown"

}, sprites.player2);

function verificarFimDeJogo() {

    if (p1.health <= 0 || p2.health <= 0) {

        if (p1.health <= 0) {
            console.log("Player 2 venceu!");
        } else {
            console.log("Player 1 venceu!");
        }

        setTimeout(() => {
            reset();
        }, 200);

        return true;
    }

    return false;
}

function loop() {

    drawArena();

    p1.update(p2);
    p2.update(p1);

    p1.draw();
    p2.draw();

    drawHealth();

    if (verificarFimDeJogo()) {
        requestAnimationFrame(loop);
        return;
    }

    requestAnimationFrame(loop);

}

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



loop();
