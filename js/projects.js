const projectsGrid = document.querySelector("#projects-grid");
const projectsError = document.querySelector("#projects-error");

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function createCarousel(project, projectIndex) {
    const carouselId = `project-carousel-${projectIndex}`;
    const carousel = createElement("div", "carousel slide project-image-frame");
    carousel.id = carouselId;
    carousel.dataset.bsRide = "false";

    const inner = createElement("div", "carousel-inner h-100");
    project.images.forEach((image, imageIndex) => {
        const item = createElement("div", `carousel-item h-100${imageIndex === 0 ? " active" : ""}`);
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

function createProjectCard(project, index) {
    const column = createElement("div", "col");
    const article = createElement("article", "card project-card");
    article.appendChild(createCarousel(project, index));

    const body = createElement("div", "card-body d-flex flex-column");
    const heading = createElement("h2", "card-title", project.title);
    const description = createElement("p", "card-text flex-grow-1", project.description);
    body.append(heading, description);

    if (project.images.length > 1) {
        body.appendChild(createElement("span", "image-count", `${project.images.length} photos`));
    }
    else{
        body.appendChild(createElement("span", "image-count", "1 photo"));
    }

    article.appendChild(body);
    column.appendChild(article);
    return column;
}

async function loadProjects() {
    try {
        const response = await fetch("data/projects.generated.json");
        if (!response.ok) throw new Error(`Project request failed: ${response.status}`);

        const projects = await response.json();
        const fragment = document.createDocumentFragment();
        projects.forEach((project, index) => fragment.appendChild(createProjectCard(project, index)));
        projectsGrid.appendChild(fragment);
    } catch (error) {
        console.error(error);
        projectsError.classList.remove("d-none");
    }
}

loadProjects();
