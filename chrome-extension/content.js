function getProductImages() {
    const images = document.querySelectorAll("img");
    const products = [];
    const seen = new Set();

    images.forEach((img) => {
        const imageUrl =
            img.currentSrc ||
            img.src ||
            img.dataset.src;

        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;

        if (!imageUrl || !imageUrl.startsWith("http")) return;
        if (width < 250 || height < 250) return;

        const ratio = width / height;

        // Remove extremely wide banners and narrow images.
        if (ratio < 0.45 || ratio > 1.8) return;

        if (seen.has(imageUrl)) return;
        seen.add(imageUrl);

        products.push({
            imageUrl,
            width,
            height,
            productName:
                img.alt ||
                img.getAttribute("title") ||
                document.title ||
                "Shopping Product"
        });
    });

    // Prioritize larger product images.
    products.sort((a, b) =>
        (b.width * b.height) - (a.width * a.height)
    );

    return products;
}

chrome.runtime.onMessage.addListener(
    (request, sender, sendResponse) => {
        if (request.action === "GET_PRODUCT_IMAGES") {
            const products = getProductImages();

            sendResponse({
                success: products.length > 0,
                products,
                count: products.length,
                website: window.location.hostname
            });
        }
    }
);