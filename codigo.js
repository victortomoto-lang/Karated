const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const ground = 370;

function drawArena() {

    ctx.fillStyle = "#252535";
    ctx.fillRect(0, 0, 900, 450);

    ctx.fillStyle = "#444";
    ctx.fillRect(0, 280, 900, 90);

    ctx.fillStyle = "#777";
    ctx.fillRect(0, ground, 900, 80);

}

const butao = {};

window.addEventListener("keydown", e => {
    butao[e.key.toLowerCase()] = true;
});

window.addEventListener("keyup", e => {
    butao[e.key.toLowerCase()] = false;
});

class Luyador {

    constructor(x, color, controls) {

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

    }
    checkHit(opponent) {

        if (this.attackTimer <= 0) return;

        let range = this.attackType === "punch" ? 60 : 80;

        let distance = Math.abs(
            (this.x + this.width / 2) -
            (opponent.x + opponent.width / 2)
        );

        if (distance <= range && !this.hitThisAttack) {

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

        ctx.fillStyle = this.color;

        ctx.fillRect(
            this.x,
            this.y,
            this.width,
            this.height
        );

    }

}

let p1 = new Luyador(180, "#00aaff", {
    left: "a",
    right: "d",
    jump: "w",
    punch: "f",
    kick: "g",
    defend: "s"

});

let p2 = new Luyador(665, "#ff3333", {
    left: "arrowleft",
    right: "arrowright",
    jump: "arrowup",
    punch: "1",
    kick: "2",
    defend: "arrowdown"

});

function loop() {

    drawArena();

    p1.update(p2);
    p2.update(p1);

    p1.draw();
    p2.draw();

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
