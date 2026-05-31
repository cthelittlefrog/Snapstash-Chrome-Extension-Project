/**
 * Snapstash
 * ----------
 * Features:
 * - Preview current tab title
 * - Save items by category
 * - Prevent duplicate items
 * - Persist data using chrome.storage.local
 * - Delete saved items
 */

const previewTitle = document.getElementById("previewTitle");
const categorySelect = document.getElementById("category");
const saveBtn = document.getElementById("saveBtn");
const listContainer = document.getElementById("list");

document.addEventListener("DOMContentLoaded", () => {
    loadCurrentTabPreview();
    renderList();

    saveBtn.addEventListener("click", saveItem);
});

/**
 * Limit title length to 50 characters.
 */
function truncateTitle(title, max = 50) {
    if (!title) return "Untitled Item";

    return title.length > max
        ? `${title.substring(0, max)}...`
        : title;
}

/**
 * Display the current tab title in the preview area.
 */
function loadCurrentTabPreview() {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        previewTitle.textContent = truncateTitle(tab.title);
    });
}

/**
 * Save the current tab to the selected category.
 */
function saveItem() {
    const category = categorySelect.value;

    if (!category) {
        alert("Please choose a category.");
        return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        const newItem = {
            title: truncateTitle(tab.title),
            url: tab.url
        };

        chrome.storage.local.get({ itemsByCategory: {} }, (data) => {
            const itemsByCategory = data.itemsByCategory;

            if (!itemsByCategory[category]) {
                itemsByCategory[category] = [];
            }

            const isDuplicate = itemsByCategory[category].some(
                item => item.url === newItem.url
            );

            if (isDuplicate) {
                alert("This item is already saved.");
                return;
            }

            itemsByCategory[category].push(newItem);

            chrome.storage.local.set({ itemsByCategory }, () => {
                previewTitle.textContent = "";
                renderList();
            });
        });
    });
}

/**
 * Permanently remove an item from a category.
 */
function deleteItem(category, url) {
    chrome.storage.local.get({ itemsByCategory: {} }, (data) => {
        const itemsByCategory = data.itemsByCategory;

        if (!itemsByCategory[category]) return;

        itemsByCategory[category] = itemsByCategory[category].filter(
            item => item.url !== url
        );

        chrome.storage.local.set({ itemsByCategory }, renderList);
    });
}

/**
 * Render all saved categories and items.
 */
function renderList() {
    chrome.storage.local.get({ itemsByCategory: {} }, (data) => {
        listContainer.innerHTML = "";

        Object.entries(data.itemsByCategory).forEach(([category, items]) => {
            if (!items.length) return;

            const header = document.createElement("li");
            header.innerHTML = `<strong>${category}</strong>`;
            listContainer.appendChild(header);

            items.forEach(item => {
                const li = document.createElement("li");

                li.innerHTML = `
                    <div class="item-row">
                        <a class="item-link" href="${item.url}" target="_blank">
                            ${item.title}
                        </a>

                        <button class="delete-btn" title="Delete">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                `;

                li.querySelector(".delete-btn").addEventListener("click", (e) => {
                    e.preventDefault();
                    deleteItem(category, item.url);
                });

                listContainer.appendChild(li);
            });
        });
    });
}