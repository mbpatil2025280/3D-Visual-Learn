import os

base_dir = r"c:\New folder\htdocs\Mini project"

template = """<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>{title}</title>
  <link rel="stylesheet" href="{css_path}">
</head>
<body>

<h1>📚 {title}</h1>

<div class="grid">
{links}
</div>

</body>
</html>
"""

for root, dirs, files in os.walk(base_dir):
    # skip the base_dir itself to not overwrite the main index files unless needed
    # actually, we only want to process folders inside "Xth standard"
    if "standard" not in root.lower() and root != base_dir:
        continue
        
    html_files = [f for f in files if f.endswith('.html') and f != 'index.html' and 'standard' not in f.lower() and f not in ('dashboard.html', 'landing.html', 'lessons.html', 'welcome.html')]
    
    if not html_files:
        continue
        
    # We only want to add indices in the leaf folders, mostly subject folders.
    # Wait, 12th standard itself has some html files. If we add an index.html there it will override `12th standard\index.html` if it exists. But 12th standard.html exists so maybe no index.html is there.
    # Actually, the user says "add 1st like all pages insode the project like 2nd screenshot" -> this refers to the folders showing "Index of..." pages.
    # Let's generate index.html in every folder that has html files, except if it's the root directory.
    if root == base_dir:
        continue
        
    # generate index.html for this root
    folder_name = os.path.basename(root).title()
    if folder_name.endswith(" Standard"):
        title = "Topics"
    else:
        title = folder_name.replace("_", " ")

    rel_depth = root.replace(base_dir, "").count(os.sep)
    css_path = "../" * rel_depth + "style.css"
    
    links_html = []
    for f in html_files:
        display_name = f.replace(".html", "").replace("_", " ")
        links_html.append(f'  <a href="{f}">{display_name}</a>')
        
    content = template.format(
        title=title,
        css_path=css_path,
        links="\n".join(links_html)
    )
    
    index_path = os.path.join(root, "index.html")
    with open(index_path, "w", encoding="utf-8") as out:
        out.write(content)
        print(f"Created {index_path}")
