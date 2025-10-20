// scripts/detectAppType.js
const fs = require('fs');
const path = require('path');

function detectAppType() {
    const indicators = {
        mobile: 0,
        web: 0
    };

    // 1. 检查 package.json
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const mobileDeps = ['lib-flexible', 'postcss-pxtorem', 'vconsole', 'better-scroll'];
    const webDeps = ['antd', 'react-router-dom'];

    mobileDeps.forEach(dep => {
        if (pkg.dependencies?.[dep]) indicators.mobile++;
    });

    webDeps.forEach(dep => {
        if (pkg.dependencies?.[dep]) indicators.web++;
    });

    // 2. 检查 index.html
    const html = fs.readFileSync('public/index.html', 'utf8');
    if (html.includes('user-scalable=no')) indicators.mobile += 2;
    if (html.includes('maximum-scale=1.0')) indicators.mobile += 2;

    // 3. 检查 CSS 文件
    const cssFiles = findFiles('src', /\.css$/);
    cssFiles.forEach(file => {
        const content = fs.readFileSync(file, 'utf8');
        if (content.includes('vw') || content.includes('vh')) indicators.mobile++;
        if (content.includes('max-width: 1200px')) indicators.web++;
        if (content.includes('calc(100vw / 3.75)')) indicators.mobile += 2;
    });

    // 4. 检查 JSX 文件
    const jsxFiles = findFiles('src', /\.(jsx?|tsx?)$/);
    jsxFiles.forEach(file => {
        const content = fs.readFileSync(file, 'utf8');
        if (content.includes('onTouchStart')) indicators.mobile++;
        if (content.includes('onMouseEnter')) indicators.web++;
    });

    // 输出结果
    console.log('\n📊 应用类型检测结果：');
    console.log(`移动端特征得分: ${indicators.mobile}`);
    console.log(`网页端特征得分: ${indicators.web}`);

    if (indicators.mobile > indicators.web) {
        console.log('\n✅ 判定：这是一个 H5 移动端应用');
    } else if (indicators.web > indicators.mobile) {
        console.log('\n✅ 判定：这是一个传统网页应用');
    } else {
        console.log('\n⚠️  判定：响应式应用（兼顾移动和桌面）');
    }
}

function findFiles(dir, pattern) {
    let results = [];
    const files = fs.readdirSync(dir);

    files.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
            results = results.concat(findFiles(filePath, pattern));
        } else if (pattern.test(file)) {
            results.push(filePath);
        }
    });

    return results;
}

detectAppType();