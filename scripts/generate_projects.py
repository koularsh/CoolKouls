#!/usr/bin/env python3
"""Build the website's project manifest from project metadata and image folders."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = PROJECT_ROOT / "data" / "projects.json"
OUTPUT_FILE = PROJECT_ROOT / "data" / "projects.generated.json"
IMAGES_DIRECTORY = (PROJECT_ROOT / "images").resolve()
IMAGE_EXTENSIONS = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}


def natural_sort_key(path: Path) -> list[object]:
    """Sort names such as photo2.jpg before photo10.jpg."""
    relative_name = path.relative_to(IMAGES_DIRECTORY).as_posix().lower()
    return [int(part) if part.isdigit() else part for part in re.split(r"(\d+)", relative_name)]


def read_projects() -> list[dict[str, object]]:
    """Read and perform basic validation on the hand-edited project data."""
    try:
        projects = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except FileNotFoundError as error:
        raise ValueError(f"Project data was not found: {DATA_FILE}") from error
    except json.JSONDecodeError as error:
        raise ValueError(
            f"Invalid JSON in {DATA_FILE.name} at line {error.lineno}, column {error.colno}: {error.msg}"
        ) from error

    if not isinstance(projects, list):
        raise ValueError(f"{DATA_FILE.name} must contain a JSON list of projects.")

    return projects


def find_images(folder_name: str) -> list[str]:
    """Return web paths for all supported images inside one project folder."""
    project_folder = (IMAGES_DIRECTORY / folder_name).resolve()

    try:
        project_folder.relative_to(IMAGES_DIRECTORY)
    except ValueError as error:
        raise ValueError(f'Folder "{folder_name}" points outside the images directory.') from error

    if not project_folder.is_dir():
        raise ValueError(f'Image folder does not exist: images/{folder_name}')

    image_files = sorted(
        (
            path
            for path in project_folder.rglob("*")
            if path.is_file() and path.suffix.lower() in IMAGE_EXTENSIONS
        ),
        key=natural_sort_key,
    )

    if not image_files:
        raise ValueError(f'No supported images were found in images/{folder_name}')

    return [path.relative_to(PROJECT_ROOT).as_posix() for path in image_files]


def generate_manifest(projects: list[dict[str, object]]) -> list[dict[str, object]]:
    """Combine project metadata with the images discovered on disk."""
    generated_projects: list[dict[str, object]] = []
    errors: list[str] = []
    seen_titles: set[str] = set()

    for position, project in enumerate(projects, start=1):
        if not isinstance(project, dict):
            errors.append(f"Project {position} must be a JSON object.")
            continue

        title = project.get("title")
        description = project.get("description")
        folder = project.get("folder", title)
        tags = project.get("tags")
        draft = project.get("draft", False)

        if not isinstance(title, str) or not title.strip():
            errors.append(f"Project {position} needs a non-empty title.")
            continue
        if title in seen_titles:
            errors.append(f'Duplicate project title: "{title}"')
            continue
        seen_titles.add(title)

        if not isinstance(draft, bool):
            errors.append(f'Project "{title}" has an invalid draft value; use true or false.')
            continue
        if draft:
            continue

        if not isinstance(description, str) or not description.strip():
            errors.append(f'Project "{title}" needs a non-empty description.')
            continue
        if not isinstance(folder, str) or not folder.strip():
            errors.append(f'Project "{title}" has an invalid folder name.')
            continue
        if (
            not isinstance(tags, list)
            or not tags
            or any(not isinstance(tag, str) or not tag.strip() for tag in tags)
        ):
            errors.append(f'Project "{title}" needs at least one non-empty tag.')
            continue

        cleaned_tags = [tag.strip() for tag in tags]
        normalized_tags = [tag.casefold() for tag in cleaned_tags]
        if len(normalized_tags) != len(set(normalized_tags)):
            errors.append(f'Project "{title}" contains duplicate tags.')
            continue

        try:
            images = find_images(folder)
        except ValueError as error:
            errors.append(f'Project "{title}": {error}')
            continue

        generated_projects.append(
            {
                "title": title,
                "images": images,
                "description": description,
                "tags": cleaned_tags,
            }
        )

    if errors:
        formatted_errors = "\n".join(f"  - {error}" for error in errors)
        raise ValueError(f"Could not generate the project manifest:\n{formatted_errors}")

    return generated_projects


def main() -> int:
    try:
        projects = read_projects()
        manifest = generate_manifest(projects)
    except ValueError as error:
        print(error, file=sys.stderr)
        return 1

    output = json.dumps(manifest, indent=4, ensure_ascii=False) + "\n"
    OUTPUT_FILE.write_text(output, encoding="utf-8")

    image_count = sum(len(project["images"]) for project in manifest)
    draft_count = sum(project.get("draft") is True for project in projects)
    print(f"Generated {OUTPUT_FILE.relative_to(PROJECT_ROOT)}")
    print(f"Found {len(manifest)} published projects and {image_count} images.")
    if draft_count:
        print(f"Skipped {draft_count} draft projects.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
