const scanButton = document.getElementById("scanButton");
const status = document.getElementById("status");
const imageGrid = document.getElementById("imageGrid");

let selectedProduct = null;
let selectedWebsite = "";

// Create Try This Outfit button
const tryOnButton = document.createElement("button");

tryOnButton.id = "tryOnButton";
tryOnButton.textContent = "Try This Outfit";
tryOnButton.disabled = true;

tryOnButton.style.width = "100%";
tryOnButton.style.padding = "12px";
tryOnButton.style.marginTop = "15px";
tryOnButton.style.border = "none";
tryOnButton.style.borderRadius = "8px";
tryOnButton.style.background = "#16a34a";
tryOnButton.style.color = "white";
tryOnButton.style.fontWeight = "bold";
tryOnButton.style.cursor = "pointer";

document.body.appendChild(tryOnButton);


// Scan shopping website
scanButton.addEventListener("click", async () => {

    status.textContent = "Scanning shopping website...";
    imageGrid.innerHTML = "";

    selectedProduct = null;
    tryOnButton.disabled = true;

    try {

        const [tab] = await chrome.tabs.query({
            active: true,
            currentWindow: true
        });

        if (!tab || !tab.id) {
            status.textContent = "Unable to access website.";
            return;
        }

        chrome.tabs.sendMessage(
            tab.id,
            { action: "GET_PRODUCT_IMAGES" },
            (response) => {

                if (chrome.runtime.lastError) {
                    status.textContent =
                        "Refresh the shopping page and try again.";
                    return;
                }

                if (!response || !response.success) {
                    status.textContent = "No product images found.";
                    return;
                }

                selectedWebsite = response.website || "Shopping website";

                status.textContent =
                    response.count + " images found on " +
                    selectedWebsite;

                displayImages(response.products);
            }
        );

    } catch (error) {

        status.textContent = "Something went wrong.";
        console.error(error);
    }
});


// Display detected clothing images
function displayImages(products) {

    imageGrid.innerHTML = "";

    products.forEach((product) => {

        const card = document.createElement("div");
        card.className = "image-card";

        const image = document.createElement("img");

        image.src = product.imageUrl;
        image.alt = product.productName;

        image.onerror = () => {
            card.remove();
        };

        const name = document.createElement("span");

        name.textContent =
            product.productName || "Clothing Item";

        card.appendChild(image);
        card.appendChild(name);

        card.addEventListener("click", async () => {

            document.querySelectorAll(".image-card")
                .forEach(item =>
                    item.classList.remove("selected")
                );

            card.classList.add("selected");

            selectedProduct = product;

            await chrome.storage.local.set({
                selectedProduct: product
            });

            tryOnButton.disabled = false;

            status.textContent =
                "Outfit selected! Click Try This Outfit.";
        });

        imageGrid.appendChild(card);
    });
}


// Open VirtualFit AI with selected clothing
tryOnButton.addEventListener("click", () => {

    if (!selectedProduct) {
        status.textContent = "Please select an outfit first.";
        return;
    }

    const imageUrl = encodeURIComponent(
        selectedProduct.imageUrl
    );

    const productName = encodeURIComponent(
        selectedProduct.productName || "Selected Outfit"
    );

    const website = encodeURIComponent(
        selectedWebsite || "Shopping website"
    );

    const url =
        `http://localhost:5173/?productImage=${imageUrl}` +
        `&productName=${productName}` +
        `&source=${website}`;

    chrome.tabs.create({ url });
});