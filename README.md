# CoolKouls

A responsive gallery for CoolKouls woodworking and art projects.

## Add or edit a project

Project titles, descriptions, and tags live in `data/projects.json`. The image paths are generated automatically from folders inside `images`.

For a project whose title and folder have the same name, add:

```json
{
    "title": "Texas Clock",
    "tags": ["Clocks", "Lighting", "Wall Decor"],
    "description": "A clock made from wood and epoxy resin with a light inside."
}
```

If the folder name is different from the displayed title, add the optional `folder` property:

```json
{
    "title": "Eagle Statuette",
    "folder": "Eagle",
    "tags": ["Showpieces", "Decor"],
    "description": "A wooden eagle and display stand that we made and painted."
}
```

To add a project:

1. Add a folder containing the project's photos inside `images`.
2. Add its title, description, and one or more tags to `data/projects.json`.
3. Run `python scripts/generate_projects.py`.
4. Refresh the Projects page. Put the newest project first in the JSON if you want it to appear first.

The generator searches each project folder and its subfolders for `.avif`, `.gif`, `.jpeg`, `.jpg`, `.png`, and `.webp` files. It sorts numbered filenames naturally, so `photo2.jpg` appears before `photo10.jpg`. The page creates the card and image carousel automatically. Tags also become filter buttons automatically, so adding a new tag to the project data is enough to add it to the filter list.

`data/projects.generated.json` is generated for the website and should be committed when publishing the site. Do not edit that file by hand; your changes would be replaced the next time the generator runs.

### Draft projects

Projects can be prepared before their images and descriptions are ready:

```json
{
    "title": "Project name",
    "tags": [],
    "description": "",
    "draft": true
}
```

The generator skips draft projects, so unfinished entries and empty image folders do not affect the website. When a project is ready, add its images, description, and tags, then remove the `draft` property (or change it to `false`) before running the generator.

## View the site locally

Generate the project manifest first:

```powershell
python scripts/generate_projects.py
```

Then start a local server:

```powershell
python -m http.server 8000
```

Visit `http://localhost:8000/index.html`. If the server is already running, you only need to regenerate the manifest and refresh the page after adding images or changing project information.

## Publish with GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the site whenever changes are pushed to the `main` branch. It regenerates the project catalog and prepares only the public website files.

In the repository's GitHub settings, open **Pages** and select **GitHub Actions** as the source. After the first successful deployment, the website will be available at `https://koularsh.github.io/CoolKouls/`.
