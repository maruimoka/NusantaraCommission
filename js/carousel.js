// ===== SLIDER GAMBAR =====
function buildCarousel(urls, alt = "") {
    urls = (urls || []).filter(Boolean);

    const wrap = document.createElement("div");
    wrap.className = "carousel";

    const track = document.createElement("div");
    track.className = "carousel-track";

    urls.forEach((u, i) => {
        const slide = document.createElement("div");
        slide.className = "carousel-slide";

        const img = document.createElement("img");
        img.src = u;
        img.alt = alt;
        img.draggable = false;

        // tinggi box mengikuti rasio gambar pertama
       if (i === 0) {
    img.onload = () => {
        wrap.style.aspectRatio = img.naturalWidth + " / " + img.naturalHeight;
        wrap.style.setProperty("--ratio", img.naturalWidth / img.naturalHeight);
    };
        }
        slide.appendChild(img);
        track.appendChild(slide);
    });

    wrap.appendChild(track);

    const shield = document.createElement("div");
    shield.className = "img-shield";
    wrap.appendChild(shield);

    if (urls.length > 1) {
        let index = 0;
        const dots = document.createElement("div");
        dots.className = "carousel-dots";

        const go = (n) => {
            index = (n + urls.length) % urls.length;
            track.style.transform = `translateX(-${index * 100}%)`;
            [...dots.children].forEach((d, i) =>
                d.classList.toggle("active", i === index));
        };

        urls.forEach((_, i) => {
            const d = document.createElement("span");
            if (i === 0) d.className = "active";
            dots.appendChild(d);
        });

        const mkBtn = (cls, label, step) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "carousel-btn " + cls;
            b.innerHTML = label;
            b.onclick = (e) => { e.stopPropagation(); go(index + step); };
            return b;
        };

        wrap.append(mkBtn("prev", "&#10094;", -1), mkBtn("next", "&#10095;", 1), dots);

        // geser jari di HP
        let startX = 0;
        wrap.addEventListener("touchstart", e => { startX = e.touches[0].clientX; }, { passive: true });
        wrap.addEventListener("touchend", e => {
            const dx = e.changedTouches[0].clientX - startX;
            if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        });
    }
    return wrap;
}

// daftar gambar (fallback ke image_url untuk data lama)
function getImages(item) {
    return (item.image_urls && item.image_urls.length)
        ? item.image_urls
        : [item.image_url];
}

// ===== UPLOADER MULTI-FILE UNTUK FORM =====
function createMultiUploader({ input, thumbs, getMax }) {
    let files = [];

    function render() {
        thumbs.innerHTML = "";
        files.forEach((f, i) => {
            const box = document.createElement("div");
            box.className = "thumb";

            const img = document.createElement("img");
            img.src = URL.createObjectURL(f);
            img.draggable = false;

            const x = document.createElement("button");
            x.type = "button";
            x.textContent = "×";
            x.onclick = () => { files.splice(i, 1); render(); };

            box.append(img, x);
            thumbs.appendChild(box);
        });
    }

    input.multiple = true;
    input.addEventListener("change", () => {
        for (const f of input.files) {
            if (files.length >= getMax()) {
                alert("Maksimal " + getMax() + " gambar");
                break;
            }
            if (f.type.startsWith("image/")) files.push(f);
        }
        input.value = "";
        render();
    });

    return {
        getFiles: () => files,
        reset: () => { files = []; render(); },
        trim: () => { files = files.slice(0, getMax()); render(); }
    };
}

// upload semua file, kembalikan array URL publik
async function uploadArtworkImages(files, artistId) {
    const urls = [];
    for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const ext = f.name.split(".").pop();
        const path = `${artistId}/${Date.now()}-${i}.${ext}`;

        const { error } = await supabaseClient.storage
            .from("artworks").upload(path, f);
        if (error) throw error;

        urls.push(
            supabaseClient.storage.from("artworks").getPublicUrl(path).data.publicUrl
        );
    }
    return urls;
}
