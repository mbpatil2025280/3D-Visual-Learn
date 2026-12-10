const fs = require('fs');
const path = require('path');

const baseDir = path.resolve(__dirname);

const template = (title, cssPath, links) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <link rel="stylesheet" href="${cssPath}">
</head>
<body>

<h1>📚 ${title}</h1>

<div class="grid">
${links}
</div>

</body>
</html>
`;

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        file = path.resolve(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else {
            results.push(file);
        }
    });
    return results;
}

const allFiles = walk(baseDir);
const htmlFiles = allFiles.filter(f => f.endsWith('.html'));

// Group by directory
const dirs = {};
htmlFiles.forEach(f => {
    const dir = path.dirname(f);
    if (!dirs[dir]) dirs[dir] = [];
    dirs[dir].push(f);
});

Object.keys(dirs).forEach(dir => {
    // Only process subdirectories containing 'standard' in their path, but ignore the ones directly in 'Mini project' if we just want subtopics
    // Wait, let's just do it for folders that are not the base directory
    if (dir === baseDir) return;

    const filesInDir = dirs[dir];
    const targetHtmls = filesInDir.filter(f => {
        const name = path.basename(f);
        return name !== 'index.html' && 
               !name.toLowerCase().includes('standard') && 
               !['dashboard.html', 'landing.html', 'lessons.html', 'welcome.html'].includes(name);
    });

    if (targetHtmls.length === 0) return;

    let folderName = path.basename(dir).trim();
    // Capitalize first letter
    folderName = folderName.charAt(0).toUpperCase() + folderName.slice(1);
    
    let title = folderName.toLowerCase().includes('standard') ? 'Topics' : folderName.replace(/_/g, " ");

    const relPath = path.relative(baseDir, dir);
    const depth = relPath.split(path.sep).length;
    let cssPath = '';
    for(let i=0; i<depth; i++) cssPath += '../';
    cssPath += 'style.css';

    let linksHtml = targetHtmls.map(f => {
        const name = path.basename(f);
        const displayName = name.replace('.html', '').replace(/_/g, ' ');
        return `  <a href="${name}">${displayName}</a>`;
    }).join('\n');

    const content = template(title, cssPath, linksHtml);
    const indexPath = path.join(dir, 'index.html');
    fs.writeFileSync(indexPath, content, 'utf8');
    console.log(`Created ${indexPath}`);
});
