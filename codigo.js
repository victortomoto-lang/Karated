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

function loop() {

    drawArena();

    requestAnimationFrame(loop);

}

loop();