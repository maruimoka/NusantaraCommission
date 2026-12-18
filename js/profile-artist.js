// =========================
// ELEMENT
// =========================

const commissionSection = document.getElementById("commissionSection");
const gallerySection = document.getElementById("gallerySection");

const commissionTab = document.getElementById("commissionTab");
const galleryTab = document.getElementById("galleryTab");

const previewModal = document.getElementById("previewModal");
const closePreview = document.getElementById("closePreview");

const bannerImage = document.getElementById("bannerImage");
const bannerInput = document.getElementById("bannerInput");

const postModal = document.getElementById("postModal");
const openPostBtn = document.getElementById("openPostBtn");
const closePostModal = document.getElementById("closePostModal");

const savePostBtn = document.getElementById("savePostBtn");

const postImageInput = document.getElementById("postImageInput");
const postPreviewImage = document.getElementById("postPreviewImage");
const postUploadContent = document.getElementById("postUploadContent");

const postTitle = document.getElementById("postTitle");
const postDescription = document.getElementById("postDescription");
const postPrice = document.getElementById("postPrice");
const postMature = document.getElementById("postMature");
const editMature = document.getElementById("editMature");

const postCommissionTab = document.getElementById("postCommissionTab");
const postGalleryTab = document.getElementById("postGalleryTab");
const postPriceLabel = document.getElementById("postPriceLabel");

const editBtn = document.querySelector(".edit-btn");

const editModal = document.getElementById("editModal");

const closeEdit = document.getElementById("closeEdit");

const saveEditBtn = document.getElementById("saveEditBtn");

const imageInput = document.getElementById("imageInput");

const imagePreview = document.getElementById("imagePreview");

const uploadContent = document.getElementById("uploadContent");

const commissionBtn =
document.getElementById("editCommissionTab");

const galleryBtn =
document.getElementById("editGalleryTab");
const priceInput =
document.getElementById("editPrice");

const priceLabel =
document.getElementById("priceLabel");

document.addEventListener("contextmenu", (e) => {
    if (e.target.closest("img, video, .img-shield")) {
        e.preventDefault();
    }
});

document.addEventListener("dragstart", (e) => {
    if (e.target.tagName === "IMG") e.preventDefault();
});

const deleteBtn = document.querySelector(".delete-btn");

let currentProfile = null;
let postCategory = "commission";
let selectedArtwork = null;

const postDescLabel = document.getElementById("postDescLabel");
const postFileHint  = document.getElementById("postFileHint");

const postUploader = createMultiUploader({
    input: postImageInput,
    thumbs: document.getElementById("postThumbs"),
    getMax: () => postCategory === "commission" ? 4 : 1
});

const editThumbs   = document.getElementById("editThumbs");
const editDescLabel = document.getElementById("editDescLabel");
const editFileHint  = document.getElementById("editFileHint");

let editItems = [];      // isi: { url } untuk gambar lama, { file } untuk gambar baru
let originalUrls = [];


// =========================
// LOAD PROFILE
// =========================

async function loadProfile() {

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) return;

    const { data: profile, error } = await supabaseClient
        .from("artist_profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

    if (error) {
        console.log(error);
        return;
    }

    currentProfile = profile;

    // Jumlah followers artist
const { count: followersCount } =
await supabaseClient
    .from("followers")
    .select("*", {
        count: "exact",
        head: true
    })
    .eq("artist_id", profile.id);

// Jumlah artist yang di-follow user ini
const { count: followingCount } =
await supabaseClient
    .from("followers")
    .select("*", {
        count: "exact",
        head: true
    })
    .eq("user_id", user.id);

document.getElementById("followersCount").textContent =
followersCount ?? 0;

document.getElementById("followingCount").textContent =
followingCount ?? 0;

    document.getElementById("profileName").textContent =
        profile.display_name || "New Artist";

    document.getElementById("profileBio").textContent =
        profile.bio || "No bio yet.";

   document.querySelector(".profileavatar img").src =
    profile.profile_image ||
    "asset/imagesbanner1.png";

    bannerImage.src =
        profile.banner_image ||
        "asset/default-banner.jpg";
}


// =========================
// CLICK BANNER
// =========================

bannerImage.addEventListener("click", () => {

    bannerInput.click();

});


// =========================
// CHANGE BANNER
// =========================

bannerInput.addEventListener("change", async function () {

    const file = this.files[0];

    if (!file) return;

    // Preview dulu

    const reader = new FileReader();

    reader.onload = function (e) {

        bannerImage.src = e.target.result;

    };

    reader.readAsDataURL(file);

    // Login

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {

        alert("Belum login");

        return;

    }

    const userId = user.id;

    const ext = file.name.split(".").pop();

    const filePath =
        `${userId}/banner.${ext}`;

    // Upload Storage

    const {
        error: uploadError
    } = await supabaseClient.storage
        .from("avatars")
        .upload(filePath, file, {

            upsert: true

        });

    if (uploadError) {

        alert(uploadError.message);

        return;

    }

    const {
        data: publicUrlData
    } = supabaseClient.storage
        .from("avatars")
        .getPublicUrl(filePath);

    // Simpan ke DB

    const {
        error
    } = await supabaseClient
        .from("artist_profiles")
        .update({

            banner_image:
                publicUrlData.publicUrl,
            is_mature:
                document.getElementById("editMature").checked

        })
                             
    .eq("user_id", userId);

    if (error) {

        alert(error.message);

        return;

    }

    currentProfile.banner_image =
        publicUrlData.publicUrl;

    console.log("Banner updated!");
    
    
});

// =========================
// LOAD ARTWORK
// =========================

async function loadArtwork() {

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) return;

    // Ambil artist profile
    const { data: profile, error: profileError } =
        await supabaseClient
            .from("artist_profiles")
            .select("id")
            .eq("user_id", user.id)
            .single();

    if (profileError) {

        console.log(profileError);

        return;

    }

    // Ambil semua artwork milik artist

    const { data: artworks, error } =
        await supabaseClient
            .from("artwork")
            .select("*")
            .eq("artist_id", profile.id)
            .order("created_at", {
                ascending: false
            });

    if (error) {

        console.log(error);

        return;

    }

    const commissions =
        artworks.filter(item =>
            item.category === "commission"
        );

    const galleries =
        artworks.filter(item =>
            item.category === "gallery"
        );

    renderCards(
        commissions,
        commissionSection,
        "COMMISSION"
    );

    renderCards(
        galleries,
        gallerySection,
        "GALLERY"
    );

}


// =========================
// RENDER CARD
// =========================

// Escape teks supaya aman dari HTML injection
function esc(text){
    const d = document.createElement("div");
    d.textContent = text ?? "";
    return d.innerHTML;
}

function renderCards(data, container, type) {

    container.innerHTML = "";

    if (!data.length) {
        container.innerHTML = `
            <div class="empty-card">
                <h3>No ${type} Yet</h3>
            </div>`;
        return;
    }
    
     data.forEach(item => {

        const card = document.createElement("div");
        card.className = "card";

        card.innerHTML = `
            <div class="art-image"></div>

            <div class="card-content">
                <span class="tag ${item.category}">
                    ${item.category.toUpperCase()}
                </span>
                ${item.is_mature ? '<span class="tag r18">R18</span>' : ''}

                <h3></h3>

                ${item.category === "commission"
                    ? `<p class="price">Rp ${Number(item.price).toLocaleString("id-ID")}</p>`
                    : ""}
            </div>
        `;

        card.querySelector("h3").textContent = item.title;
        card.querySelector(".art-image")
            .appendChild(buildCarousel(getImages(item), item.title));

        card.onclick = () => openPreview(item);
        container.appendChild(card);
    });
}


// =========================
// PREVIEW MODAL
// =========================

function openPreview(item){

    selectedArtwork = item;

    // Slider gambar
    document.getElementById("modalCarousel")
        .replaceChildren(buildCarousel(getImages(item), item.title));

    document.getElementById("modalTitle").textContent = item.title;

    // Harga hanya untuk commission
    const priceEl = document.getElementById("modalPrice");
    if (item.category === "commission" && item.price != null) {
        priceEl.style.display = "block";
        priceEl.textContent =
            `Rp ${Number(item.price).toLocaleString("id-ID")}`;
    } else {
        priceEl.style.display = "none";
    }

    // Tag
    const tags = document.getElementById("modalTags");
    tags.innerHTML = "";
    if (item.category === "commission") {
        tags.innerHTML += `<span class="tag commission">COMMISSION</span>`;
    }
    if (item.is_mature) {
        tags.innerHTML += `<span class="tag r18">R18</span>`;
    }

    // Label: TnC untuk komisi, Description untuk gallery
    document.getElementById("descTitle").textContent =
        item.category === "commission" ? "TnC Commission" : "Description";

    const desc = (item.description || "").trim();
    document.getElementById("descBox").style.display = desc ? "block" : "none";
    document.getElementById("modalDescription").textContent = desc;

    document.getElementById("editMature").checked = !!item.is_mature;

    previewModal.style.display = "flex";
}


closePreview.onclick = function () {

    previewModal.style.display = "none";

};


window.addEventListener("click", function (e) {

    if (e.target === previewModal) {

        previewModal.style.display = "none";

    }

});


// =========================
// TAB
// =========================

gallerySection.style.display = "none";

commissionTab.onclick = function () {
    commissionSection.style.display = "grid";
    gallerySection.style.display = "none";
    commissionTab.classList.add("active");
    galleryTab.classList.remove("active");
};

galleryTab.onclick = function () {
    commissionSection.style.display = "none";
    gallerySection.style.display = "grid";
    galleryTab.classList.add("active");
    commissionTab.classList.remove("active");
};

// =========================
// REFRESH PROFILE
// =========================

async function refreshProfile() {

    await loadProfile();

    await loadArtwork();
    selectedArtwork = null;
    previewModal.style.display = "none";

}


// =========================
// INIT
// =========================

async function init() {

    const {
        data: { session }
    } = await supabaseClient.auth.getSession();

    if (!session) {

        window.location.href = "index.html";

        return;

    }

    await loadProfile();

    await loadArtwork();

}

init();


// =========================
// OPTIONAL HELPER
// =========================

async function getCurrentArtist() {

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) return null;

    const { data } =
        await supabaseClient
            .from("artist_profiles")
            .select("*")
            .eq("user_id", user.id)
            .single();

    return data;

}


// =========================
// RELOAD SAAT LOGIN BERUBAH
// =========================

supabaseClient.auth.onAuthStateChange(
    async () => {

        await refreshProfile();

    }
);

openPostBtn.onclick = () => {

    postModal.style.display = "flex";

}

closePostModal.onclick = () => {

    postModal.style.display = "none";

    resetPostForm();

}

postCommissionTab.onclick = () => {
    postCategory = "commission";
    postCommissionTab.classList.add("active");
    postGalleryTab.classList.remove("active");

    postPrice.style.display = "block";
    postPriceLabel.style.display = "block";

    postDescLabel.textContent = "TnC Commission";
    postDescription.placeholder = "Tulis syarat & ketentuan komisi...";
    postFileHint.textContent = "PNG, JPG, GIF • Max 4 files";
};

postGalleryTab.onclick = () => {
    postCategory = "gallery";
    postGalleryTab.classList.add("active");
    postCommissionTab.classList.remove("active");

    postPrice.style.display = "none";
    postPriceLabel.style.display = "none";

    postDescLabel.textContent = "Description";
    postDescription.placeholder = "Description";
    postFileHint.textContent = "PNG, JPG, GIF • 1 file";

    postUploader.trim(); 
    };

function resetPostForm(){
    document.getElementById("postForm").reset();
    postMature.checked = false;
    postUploader.reset();
    postCommissionTab.click();
}

function showToast(text){

    const toast = document.getElementById("toast");

    toast.innerHTML = text;

    toast.classList.add("show");

    setTimeout(()=>{

        toast.classList.remove("show");

    },2000);

}

savePostBtn.onclick = async () => {

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {

        alert("Belum login");

        return;

    }
const files = postUploader.getFiles();

if (!files.length) {
    alert("Pilih gambar");
    return;
}

const { data: profile } = await supabaseClient
    .from("artist_profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();

if (!profile) {
    alert("Artist Profile tidak ditemukan");
    return;
}

let urls;
try {
    urls = await uploadArtworkImages(files, profile.id);
} catch (err) {
    alert(err.message);
    return;
}

const { error } = await supabaseClient
    .from("artwork")
    .insert({
        artist_id: profile.id,
        title: postTitle.value,
        description: postDescription.value,
        price: postCategory === "commission" ? postPrice.value : null,
        image_url: urls[0],        // sampul
        image_urls: urls,          // semua gambar
        category: postCategory,
        is_mature: postMature.checked
    });

    if (error) {

        alert(error.message);

        return;

    }

    showToast("✔ Artwork berhasil dipost!");

    postModal.style.display = "none";

    resetPostForm();

    await loadArtwork();

}

editBtn.onclick = () => {

    if (!selectedArtwork) return;

    previewModal.style.display = "none";
    editModal.style.display = "flex";

    document.getElementById("editTitle").value = selectedArtwork.title;
    document.getElementById("editDescription").value = selectedArtwork.description ?? "";
    document.getElementById("editPrice").value = selectedArtwork.price ?? "";
    document.getElementById("editMature").checked = !!selectedArtwork.is_mature;

    originalUrls = getImages(selectedArtwork).filter(Boolean);
    editItems = originalUrls.map(url => ({ url }));

    applyEditCategory(selectedArtwork.category);
};

saveEditBtn.onclick = async () => {

    if (!selectedArtwork) return;

    if (!editItems.length) {
        alert("Minimal harus ada 1 gambar");
        return;
    }

    saveEditBtn.disabled = true;

    const category = commissionBtn.classList.contains("active")
        ? "commission"
        : "gallery";

    // upload hanya gambar baru, lalu susun ulang sesuai urutan
    let urls;
    try {
        const newFiles = editItems.filter(it => it.file).map(it => it.file);
        const newUrls  = newFiles.length
            ? await uploadArtworkImages(newFiles, selectedArtwork.artist_id)
            : [];

        let k = 0;
        urls = editItems.map(it => it.url ? it.url : newUrls[k++]);
    } catch (err) {
        alert(err.message);
        saveEditBtn.disabled = false;
        return;
    }

    const { error } = await supabaseClient
        .from("artwork")
        .update({
            title: document.getElementById("editTitle").value,
            description: document.getElementById("editDescription").value,
            price: category === "commission"
                ? document.getElementById("editPrice").value
                : null,
            category,
            image_url: urls[0],
            image_urls: urls,
            is_mature: document.getElementById("editMature").checked
        })
        .eq("id", selectedArtwork.id);

    saveEditBtn.disabled = false;

    if (error) {
        alert(error.message);
        return;
    }

    // hapus dari storage gambar yang dibuang saat edit
    const removed = originalUrls
        .filter(u => !urls.includes(u))
        .map(u => u.split("/object/public/artworks/")[1])
        .filter(Boolean);

    if (removed.length) {
        const { error: rmError } = await supabaseClient.storage
            .from("artworks").remove(removed);
        if (rmError) console.log(rmError);
    }

    showToast("✔ Artwork berhasil diupdate!");

    editModal.style.display = "none";
    reseteditForm();
    await loadArtwork();
};

function reseteditForm() {

    document.getElementById("editTitle").value = "";
    document.getElementById("editDescription").value = "";
    document.getElementById("editPrice").value = "";

    imageInput.value = "";
    editItems = [];
    originalUrls = [];
    renderEditThumbs();

    applyEditCategory("commission");

    selectedArtwork = null;
}

deleteBtn.onclick = async () => {

    if (!selectedArtwork) return;

    const confirmDelete = confirm(
        "Yakin ingin menghapus artwork ini?"
    );

    if (!confirmDelete) return;

    // ==========================
    // Hapus gambar dari Storage
    // ==========================

  const paths = (selectedArtwork.image_urls?.length
        ? selectedArtwork.image_urls
        : [selectedArtwork.image_url])
    .map(u => u.split("/object/public/artworks/")[1])
    .filter(Boolean);

if (paths.length) {
    const { error: storageError } = await supabaseClient.storage
        .from("artworks")
        .remove(paths);

    if (storageError) console.log(storageError);
}

    // ==========================
    // Hapus data di Database
    // ==========================

    const { error } = await supabaseClient
        .from("artwork")
        .delete()
        .eq("id", selectedArtwork.id);

    if (error) {

        alert(error.message);

        return;

    }

    previewModal.style.display = "none";

    selectedArtwork = null;

    await loadArtwork();

    showToast("✔ Artwork berhasil dihapus!");

};

closeEdit.onclick = () => {

    editModal.style.display = "none";

};

function editMax() {
    return commissionBtn.classList.contains("active") ? 4 : 1;
}

function renderEditThumbs() {
    editThumbs.innerHTML = "";

    editItems.forEach((it, i) => {
        if (!it.preview) it.preview = it.url || URL.createObjectURL(it.file);

        const box = document.createElement("div");
        box.className = "thumb";

        const img = document.createElement("img");
        img.src = it.preview;
        img.draggable = false;

        const x = document.createElement("button");
        x.type = "button";
        x.textContent = "×";
        x.onclick = () => { editItems.splice(i, 1); renderEditThumbs(); };

        box.append(img, x);
        editThumbs.appendChild(box);
    });
}

function applyEditCategory(category) {
    const isCommission = category === "commission";

    commissionBtn.classList.toggle("active", isCommission);
    galleryBtn.classList.toggle("active", !isCommission);

    priceInput.style.display = isCommission ? "block" : "none";
    priceLabel.style.display = isCommission ? "block" : "none";

    editDescLabel.textContent = isCommission ? "TnC Commission" : "Description";
    editFileHint.textContent  = isCommission
        ? "PNG, JPG, GIF • Max 4 files"
        : "PNG, JPG, GIF • 1 file";

    // gallery hanya 1 gambar
    if (!isCommission && editItems.length > 1) {
        editItems = editItems.slice(0, 1);
    }
    renderEditThumbs();
}

commissionBtn.onclick = () => applyEditCategory("commission");
galleryBtn.onclick    = () => applyEditCategory("gallery");

imageInput.multiple = true;
imageInput.addEventListener("change", function () {
    for (const f of this.files) {
        if (editItems.length >= editMax()) {
            alert("Maksimal " + editMax() + " gambar");
            break;
        }
        if (f.type.startsWith("image/")) editItems.push({ file: f });
    }
    this.value = "";
    renderEditThumbs();
});
