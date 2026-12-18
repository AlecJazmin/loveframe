

const filters = {
    original: "none",

    // BASIC
    warm: "sepia(20%) saturate(120%)",
    rosy: "sepia(15%) saturate(140%) hue-rotate(315deg)",
    bw: "grayscale(100%)",
    vintage: "sepia(45%) contrast(90%)",

    // AESTHETIC CAMERA FILTERS
    ae: "brightness(1.12) contrast(0.92) saturate(1.15)",
    tiara: "brightness(1.12) contrast(0.88) saturate(1.2) sepia(0.08)",
    soft: "brightness(1.15) contrast(0.85) saturate(0.9)",
    dreamy: "brightness(1.18) contrast(0.85) saturate(1.15) sepia(0.12)",
    creamy: "brightness(1.08) contrast(0.9) saturate(0.85) sepia(0.15)",
    peachy: "brightness(1.1) saturate(1.25) sepia(0.12) hue-rotate(-8deg)",
    cool: "brightness(1.05) contrast(1.05) saturate(0.85) hue-rotate(8deg)",
    film: "contrast(1.15) saturate(0.8) sepia(0.2)",
    faded: "brightness(1.12) contrast(0.8) saturate(0.75)",
    rosyglow: "brightness(1.15) saturate(1.2) sepia(0.12) hue-rotate(320deg)"
};


const camera = document.getElementById("camera");
const captureButton = document.getElementById("capture-button");
const countdown = document.getElementById("countdown");
const cameraMessage = document.getElementById("camera-message");
const progress = document.getElementById("photo-progress");
const thumbnails = document.getElementById("photo-thumbnails");

let photos = [];
let selectedFilter = "original";
let stream = null;
let isCapturing = false;

// BOOTH PAGE

if (camera) {
    startCamera();

    async function startCamera() {
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "user",
                    width: { ideal: 1280 },
                    height: { ideal: 960 }
                },
                audio: false
            });

            camera.srcObject = stream;
            await camera.play();

            cameraMessage.style.display = "none";
            captureButton.disabled = false;

        } catch (error) {
            cameraMessage.textContent =
                "Camera unavailable. Please allow camera access and reload the page.";
        }
    }

    // FILTER SELECTION

    document.querySelectorAll(".filter-button").forEach(button => {
        button.addEventListener("click", () => {
            selectedFilter = button.dataset.filter;

            document.querySelectorAll(".filter-button").forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");
            camera.style.filter = filters[selectedFilter];
        });
    });

    // TAKE FOUR PHOTOS

    captureButton.addEventListener("click", async () => {
        if (isCapturing || !camera.videoWidth) return;

        isCapturing = true;
        captureButton.disabled = true;

        for (let i = 0; i < 4; i++) {
            await runCountdown();

            const photo = takePhoto();
            photos.push(photo);

            const thumbnail = document.createElement("img");
            thumbnail.src = photo;
            thumbnails.appendChild(thumbnail);

            progress.textContent = `PHOTO ${photos.length} OF 4`;
        }

        localStorage.setItem("loveframePhotos", JSON.stringify(photos));

        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }

        window.location.href = "result.html";
    });

    function runCountdown() {
        return new Promise(resolve => {
            let number = 3;

            countdown.style.display = "flex";
            countdown.textContent = number;

            const timer = setInterval(() => {
                number--;

                if (number > 0) {
                    countdown.textContent = number;
                } else {
                    clearInterval(timer);
                    countdown.textContent = "♡";

                    setTimeout(() => {
                        countdown.style.display = "none";
                        resolve();
                    }, 400);
                }
            }, 1000);
        });
    }

    function takePhoto() {
        const canvas = document.createElement("canvas");

        canvas.width = camera.videoWidth;
        canvas.height = camera.videoHeight;

        const context = canvas.getContext("2d");

        context.translate(canvas.width, 0);
        context.scale(-1, 1);
        context.filter = filters[selectedFilter];

        context.drawImage(camera, 0, 0, canvas.width, canvas.height);

        return canvas.toDataURL("image/jpeg", 0.95);
    }
}

// RESULT PAGE

const resultPhotos = document.getElementById("result-photos");

if (resultPhotos) {
    const savedPhotos = JSON.parse(
        localStorage.getItem("loveframePhotos") || "[]"
    );

    if (savedPhotos.length !== 4) {
        resultPhotos.innerHTML =
            "<p>No photo strip found. Please take your photos first.</p>";
    } else {
        savedPhotos.forEach(photo => {
            const image = document.createElement("img");
            image.src = photo;
            image.alt = "LOVEFRAME photo";
            resultPhotos.appendChild(image);
        });
    }

    
// DOWNLOAD PHOTO STRIP

document.getElementById("download-button").addEventListener("click", async () => {
    if (savedPhotos.length !== 4) return;

    const button = document.getElementById("download-button");
    button.disabled = true;
    button.textContent = "PREPARING YOUR PHOTO...";

    try {
        const images = await Promise.all(
            savedPhotos.map(src => {
                return new Promise((resolve, reject) => {
                    const img = new Image();
                    img.onload = () => resolve(img);
                    img.onerror = reject;
                    img.src = src;
                });
            })
        );

        // STRIP DIMENSIONS
        const scale = 3;
        const stripWidth = 280;
        const padding = 18;
        const photoWidth = stripWidth - (padding * 2);
        const photoHeight = photoWidth * 3 / 4;
        const gap = 9;

        const headerHeight = 65;
        const footerHeight = 55;

        const stripHeight =
            padding +
            headerHeight +
            (photoHeight * 4) +
            (gap * 3) +
            footerHeight +
            padding;

        // HIGH RESOLUTION CANVAS
        const canvas = document.createElement("canvas");
        canvas.width = stripWidth * scale;
        canvas.height = stripHeight * scale;

        const ctx = canvas.getContext("2d");

        ctx.scale(scale, scale);

        // WHITE STRIP BACKGROUND
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, stripWidth, stripHeight);

        // HEADER
        ctx.textAlign = "center";
        ctx.fillStyle = "#9f697c";
        ctx.font = "bold 23px Georgia";
        ctx.fillText("LOVEFRAME", stripWidth / 2, padding + 22);

        ctx.fillStyle = "#ad9298";
        ctx.font = "8px Arial";
        ctx.fillText(
            "CAPTURED WITH LOVE",
            stripWidth / 2,
            padding + 42
        );

        // FOUR VERTICAL PHOTOS
        let y = padding + headerHeight;

        images.forEach(img => {
            const imageRatio = img.width / img.height;
            const targetRatio = photoWidth / photoHeight;

            let sx = 0;
            let sy = 0;
            let sw = img.width;
            let sh = img.height;

            // CROP LIKE OBJECT-FIT: COVER
            if (imageRatio > targetRatio) {
                sw = img.height * targetRatio;
                sx = (img.width - sw) / 2;
            } else {
                sh = img.width / targetRatio;
                sy = (img.height - sh) / 2;
            }

            ctx.drawImage(
                img,
                sx, sy, sw, sh,
                padding, y, photoWidth, photoHeight
            );

            y += photoHeight + gap;
        });

        // FOOTER
        ctx.fillStyle = "#ad9298";
        ctx.font = "8px Arial";
        ctx.textAlign = "center";
        ctx.fillText(
            "FOUR PHOTOS · ONE LOVELY MEMORY",
            stripWidth / 2,
            y + 17
        );

        ctx.fillStyle = "#bd7e92";
        ctx.font = "17px Georgia";
        ctx.fillText("✿  ♡  ✿", stripWidth / 2, y + 39);

        // DOWNLOAD
        const link = document.createElement("a");
        link.download = "LOVEFRAME-Photostrip.png";
        link.href = canvas.toDataURL("image/png");
        link.click();

    } catch (error) {
        alert("Something went wrong while creating your photo strip.");
        console.error(error);
    }

    button.disabled = false;
    button.textContent = "DOWNLOAD PHOTO STRIP ↓";
});


    // RETAKE PHOTOS

    document.getElementById("retake-button").addEventListener("click", () => {
        localStorage.removeItem("loveframePhotos");
        window.location.href = "booth.html";
    });
}
