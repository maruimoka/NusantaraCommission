// =========================
// ELEMENT
// =========================
const galleryGrid =
document.getElementById("galleryGrid"); 

const modalImage =
document.getElementById("modalImage");

const modalTitle =
document.getElementById("modalTitle");

const modalPrice =
document.getElementById("modalPrice");

const modalDescription =
document.getElementById("modalDescription");

const modalArtist =
document.getElementById("modalArtist");

const modalArtistAvatar =
document.getElementById("modalArtistAvatar");

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('contextmenu', e => {
  if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO') {
    e.preventDefault(); }
});

document.addEventListener('dragstart', e => {
  if (e.target.tagName === 'IMG') e.preventDefault();
});

const searchInput = document.querySelector(".search-bar input");
let allArtworks = [];
let canViewMature = false;

// =========================
// LOAD HOMEPAGE
// =========================

async function loadHomepage() {
const {
    data: { user }
} = await supabaseClient.auth.getUser();

if (user) {
    const { data: profile } = await supabaseClient
        .from("artist_profiles")
        .select("adult_verified")
        .eq("user_id", user.id)
        .maybeSingle();

    canViewMature =
        profile?.adult_verified ?? false;

}
    const { data: artworks, error } = await supabaseClient
        .from("artwork")
        .select(`
        *,
        artist_profiles(
            id,
            display_name,
            profile_image,
            bio,
        bank_name,
        account_holder,
        account_number
    )
`)
        .order("created_at",{
        ascending:false
    });

    if(error){

        console.log(error);

        return;

    }

    if (error) {

        console.log(error);

        return;

    }

allArtworks = artworks.filter(artwork => {

    if (!canViewMature && artwork.is_mature) {

        return false;

    }

    return true;

});
galleryGrid.innerHTML = "";
allArtworks.forEach(renderCard);

}


// RENDER CARD

function renderCard(artwork) {
    const card = document.createElement("div");

    card.className = "art-card";
    
card.innerHTML = `
    <div class="art-image">
    <img 
    src="${artwork.image_url}" 
    alt="${artwork.title}"
    draggable="false">
    <div class="img-shield"></div>
    </div>

    <div class="card-content">

       <span class="tag ${artwork.category}">
       ${artwork.category.toUpperCase()}
       </span>
       ${artwork.is_mature ? '<span class="tag r18">R18</span>' : ''}

        <h3>${artwork.title}</h3>

        <div class="card-artist">
        <img
        src="${
            artwork.artist_profiles?.profile_image ||
            "asset/default-profile.png"
        }"
        class="artist-avatar">
        <span>
        ${
            artwork.artist_profiles?.display_name ||
            "Unknown Artist"
        }
        </span>
        </div>

        <button class="like-btn">
    <i class="fa-regular fa-heart"></i>
    <span class="like-count">0</span>
</button>
        </div>
    `;

    card.artwork = artwork;


const likeBtn = card.querySelector(".like-btn");


likeBtn.onclick = async(e)=>{

    e.stopPropagation();

    await toggleLike(
        artwork.id,
        likeBtn
    );

};



loadLike(
    artwork.id,
    likeBtn
);



card.onclick = () => {

    openPreview(artwork);

}

    galleryGrid.appendChild(card);

    

}

async function toggleLike(
    artworkId,
    button
){

    const {
        data:{
            user
        }
    } = await supabaseClient.auth.getUser();


    if(!user){

        alert("Login dulu untuk like artwork");

        return;

    }


    const {
        data:existing,
        error
    } = await supabaseClient
    .from("artwork_likes")
    .select("id")
    .eq("artwork_id", artworkId)
    .eq("user_id", user.id)
    .maybeSingle();



    if(existing){


        await supabaseClient
        .from("artwork_likes")
        .delete()
        .eq("id",existing.id);



    }
    else{


        await supabaseClient
        .from("artwork_likes")
        .insert({

            artwork_id: artworkId,
            user_id:user.id

        });


    }


    loadLike(
        artworkId,
        button
    );

}

async function loadLike(
    artworkId,
    button
){

    const {
        data,
        error
    } = await supabaseClient
    .from("artwork_likes")
    .select("*")
    .eq(
        "artwork_id",
        artworkId
    );


    if(error){

        console.log(error);
        return;

    }


    const count =
    button.querySelector(".like-count");


    count.textContent =
    data.length;


}

function openPreview(artwork){

    previewModal.style.display = "flex";

    // Gambar (sembunyikan dulu sampai selesai dimuat)
    modalImage.style.visibility = "hidden";
    modalImage.onload = () => {
        modalImage.style.visibility = "visible";
    };
    modalImage.src = artwork.image_url;

    modalTitle.textContent = artwork.title;

    // DESKRIPSI: sembunyikan kalau kosong
    const descBox = document.getElementById("descriptionBox");
    const desc = (artwork.description || "").trim();

    if (desc) {
        descBox.style.display = "block";
        modalDescription.textContent = desc;
    } else {
        descBox.style.display = "none";
    }

    // ARTIST (aman kalau artist_profiles null)
    const artist = artwork.artist_profiles;

    modalArtist.textContent = artist?.display_name || "Unknown Artist";
    modalArtistAvatar.src = artist?.profile_image || "asset/default-profile.png";

    modalArtist.onclick = (e) => {
        e.preventDefault();
        if (artist?.id) {
            window.location.href = `profile-follow.html?id=${artist.id}`;
        }
    };

    // HARGA
    if (artwork.category === "commission") {
        modalPrice.style.display = "block";
        modalPrice.textContent =
            `Rp ${Number(artwork.price).toLocaleString("id-ID")}`;
    } else {
        modalPrice.style.display = "none";
    }

    // TAG: commission dan R18
    const modalTags = document.getElementById("modalTags");
    modalTags.innerHTML = "";

    if (artwork.category === "commission") {
        modalTags.innerHTML += `<span class="tag commission">COMMISSION</span>`;
    }

    if (artwork.is_mature) {
        modalTags.innerHTML += `<span class="tag r18">R18</span>`;
    }

    // TOMBOL ORDER
    const orderBtn = document.getElementById("orderBtn");

    orderBtn.onclick = () => {
        setSelectedArtwork(artwork);
        openOrderForm();
    };
}

// HERO BANNER
// =========================
// HERO SLIDER
// =========================

const slides = document.querySelectorAll(".slide");
const dots = document.querySelectorAll(".dot");

let currentSlide = 0;

function showSlide(index){

    slides.forEach(slide =>
        slide.classList.remove("active")
    );

    dots.forEach(dot =>
        dot.classList.remove("active")
    );

    slides[index].classList.add("active");
    dots[index].classList.add("active");

}

function nextSlide(){

    currentSlide++;

    if(currentSlide >= slides.length){
        currentSlide = 0;
    }

    showSlide(currentSlide);

}

setInterval(nextSlide, 1200);

// =========================
// INIT
// =========================
searchInput.addEventListener("input", () => {

    const keyword = searchInput.value.toLowerCase().trim();

    galleryGrid.innerHTML = "";

    const filtered = allArtworks.filter(artwork => {

        const title =
            artwork.title?.toLowerCase() || "";

        const artist =
            artwork.artist_profiles?.display_name?.toLowerCase() || "";

        return (
            title.includes(keyword) ||
            artist.includes(keyword)
        );

    });

    filtered.forEach(renderCard);

});

loadHomepage();
