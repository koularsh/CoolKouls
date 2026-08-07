const projectsGrid = document.querySelector("#projects-grid");
const projectsError = document.querySelector("#projects-error");
const projectsEmpty = document.querySelector("#projects-empty");
const projectSearch = document.querySelector("#projectSearch");
const tagFilters = document.querySelector("#tagFilters");
const projectResultCount = document.querySelector("#projectResultCount");
const clearFilters = document.querySelector("#clearFilters");
const projectModalElement = document.querySelector("#projectModal");
const projectModalTitle = document.querySelector("#projectModalTitle");
const projectModalCount = document.querySelector("#projectModalCount");
const projectModalBody = document.querySelector("#projectModalBody");
let lastOpenedCard = null;
let allProjects = [];
let searchTerm = "";
const selectedTags = new Set();

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function createCarousel(project, carouselId, fullScreen = false, startingImage = 0) {
    const frameClass = fullScreen ? "project-modal-image-frame" : "project-image-frame";
    const carousel = createElement("div", `carousel slide ${frameClass}`);
    carousel.id = carouselId;
    carousel.dataset.bsRide = "false";

    const inner = createElement("div", "carousel-inner h-100");
    project.images.forEach((image, imageIndex) => {
        const item = createElement("div", `carousel-item h-100${imageIndex === startingImage ? " active" : ""}`);
        const imageElement = createElement("img", "project-image d-block");
        imageElement.src = encodeURI(image);
        imageElement.alt = `${project.title}, view ${imageIndex + 1} of ${project.images.length}`;
        imageElement.loading = "lazy";
        imageElement.decoding = "async";
        item.appendChild(imageElement);
        inner.appendChild(item);
    });
    carousel.appendChild(inner);

    if (project.images.length > 1) {
        const controls = [
            { direction: "prev", label: "Previous image", icon: "carousel-control-prev-icon" },
            { direction: "next", label: "Next image", icon: "carousel-control-next-icon" }
        ];

        controls.forEach(({ direction, label, icon }) => {
            const button = createElement("button", `carousel-control-${direction}`);
            button.type = "button";
            button.dataset.bsTarget = `#${carouselId}`;
            button.dataset.bsSlide = direction;
            button.setAttribute("aria-label", label);
            const iconElement = createElement("span", icon);
            iconElement.setAttribute("aria-hidden", "true");
            button.appendChild(iconElement);
            carousel.appendChild(button);
        });
    }

    return carousel;
}

function getActiveImageIndex(card) {
    const slides = Array.from(card.querySelectorAll(".carousel-item"));
    const activeIndex = slides.findIndex((slide) => slide.classList.contains("active"));
    return activeIndex >= 0 ? activeIndex : 0;
}

function openProjectModal(project, card) {
    const startingImage = getActiveImageIndex(card);
    const photoLabel = project.images.length === 1 ? "1 photo" : `${project.images.length} photos`;

    projectModalTitle.textContent = project.title;
    projectModalCount.textContent = photoLabel;
    projectModalBody.replaceChildren(
        createCarousel(project, "project-modal-carousel", true, startingImage)
    );

    lastOpenedCard = card;
    bootstrap.Modal.getOrCreateInstance(projectModalElement).show(card);
}

function createProjectCard(project, index) {
    const column = createElement("div", "col");
    const article = createElement("article", "card project-card");
    article.tabIndex = 0;
    article.setAttribute("role", "button");
    article.setAttribute("aria-haspopup", "dialog");
    article.setAttribute("aria-label", `View ${project.title} photos full screen`);
    article.appendChild(createCarousel(project, `project-carousel-${index}`));

    const body = createElement("div", "card-body d-flex flex-column");
    const heading = createElement("h2", "card-title", project.title);
    const description = createElement("p", "card-text flex-grow-1", project.description);
    body.append(heading, description);

    const tags = createElement("div", "project-tags d-flex flex-wrap gap-2 mb-3");
    project.tags.forEach((tag) => tags.appendChild(createElement("span", "project-tag", tag)));
    body.appendChild(tags);

    if (project.images.length > 1) {
        body.appendChild(createElement("span", "image-count", `${project.images.length} photos`));
    }
    else{
        body.appendChild(createElement("span", "image-count", "1 photo"));
    }

    article.appendChild(body);

    article.addEventListener("click", (event) => {
        if (event.target.closest(".carousel-control-prev, .carousel-control-next")) return;
        openProjectModal(project, article);
    });

    article.addEventListener("keydown", (event) => {
        if (event.target !== article || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        openProjectModal(project, article);
    });

    column.appendChild(article);
    return column;
}

function createTagButton(label, tag = "") {
    const button = createElement("button", "btn tag-filter", label);
    button.type = "button";
    button.dataset.tag = tag;
    button.setAttribute("aria-pressed", "false");

    button.addEventListener("click", () => {
        if (!tag) {
            selectedTags.clear();
        } else if (selectedTags.has(tag)) {
            selectedTags.delete(tag);
        } else {
            selectedTags.add(tag);
        }

        renderProjects();
    });

    return button;
}

function createTagFilters(projects) {
    const availableTags = [...new Set(projects.flatMap((project) => project.tags))]
        .sort((first, second) => first.localeCompare(second));

    const fragment = document.createDocumentFragment();
    fragment.appendChild(createTagButton("All projects"));
    availableTags.forEach((tag) => fragment.appendChild(createTagButton(tag, tag)));
    tagFilters.replaceChildren(fragment);
}

function updateTagButtons() {
    tagFilters.querySelectorAll(".tag-filter").forEach((button) => {
        const tag = button.dataset.tag;
        const isSelected = tag ? selectedTags.has(tag) : selectedTags.size === 0;
        button.classList.toggle("active", isSelected);
        button.setAttribute("aria-pressed", String(isSelected));
    });
}

function projectMatchesFilters(project) {
    const searchableText = [project.title, project.description, ...project.tags]
        .join(" ")
        .toLocaleLowerCase();
    const matchesSearch = !searchTerm || searchableText.includes(searchTerm);
    const matchesTags = selectedTags.size === 0
        || project.tags.some((tag) => selectedTags.has(tag));

    return matchesSearch && matchesTags;
}

function renderProjects() {
    const matchingProjects = allProjects.filter(projectMatchesFilters);
    const fragment = document.createDocumentFragment();

    matchingProjects.forEach((project, index) => {
        fragment.appendChild(createProjectCard(project, index));
    });
    projectsGrid.replaceChildren(fragment);

    const projectWord = allProjects.length === 1 ? "project" : "projects";
    projectResultCount.textContent = `Showing ${matchingProjects.length} of ${allProjects.length} ${projectWord}`;
    projectsEmpty.classList.toggle("d-none", matchingProjects.length !== 0);
    clearFilters.disabled = !searchTerm && selectedTags.size === 0;
    updateTagButtons();
}

projectModalElement.addEventListener("hidden.bs.modal", () => {
    projectModalBody.replaceChildren();
    lastOpenedCard?.focus();
    lastOpenedCard = null;
});

projectSearch.addEventListener("input", () => {
    searchTerm = projectSearch.value.trim().toLocaleLowerCase();
    renderProjects();
});

clearFilters.addEventListener("click", () => {
    projectSearch.value = "";
    searchTerm = "";
    selectedTags.clear();
    renderProjects();
    projectSearch.focus();
});

async function loadProjects() {
    try {
        const response = await fetch("data/projects.generated.json");
        if (!response.ok) throw new Error(`Project request failed: ${response.status}`);

        allProjects = await response.json();
        createTagFilters(allProjects);
        renderProjects();
    } catch (error) {
        console.error(error);
        projectsError.classList.remove("d-none");
    }
}

loadProjects();
