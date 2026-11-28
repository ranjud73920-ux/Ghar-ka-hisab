import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const androidResDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');
const iconsSrcDir = path.join(rootDir, 'android-assets', 'icons');

if (!fs.existsSync(androidResDir)) {
  console.error('Android res directory not found. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Copy pre-generated custom "घर का हिसाब" launcher icons into all Android mipmap folders
const densities = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
for (const density of densities) {
  const srcMipmap = path.join(iconsSrcDir, `mipmap-${density}`);
  const dstMipmap = path.join(androidResDir, `mipmap-${density}`);
  if (!fs.existsSync(srcMipmap)) continue;
  fs.mkdirSync(dstMipmap, {recursive: true});

  for (const filename of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
    const srcFile = path.join(srcMipmap, filename);
    const dstFile = path.join(dstMipmap, filename);
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, dstFile);
    }
  }
}

// 2. Ensure adaptive icon background matches app brand green (#15803D)
const icLauncherBgXml = path.join(androidResDir, 'values', 'ic_launcher_background.xml');
fs.mkdirSync(path.dirname(icLauncherBgXml), {recursive: true});
fs.writeFileSync(
  icLauncherBgXml,
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#15803D</color>
</resources>
`,
  'utf8',
);

// 3. Configure Android theme colors (status bar & accent green #15803D)
const colorsXml = path.join(androidResDir, 'values', 'colors.xml');
fs.writeFileSync(
  colorsXml,
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#15803D</color>
    <color name="colorPrimaryDark">#166534</color>
    <color name="colorAccent">#1D4ED8</color>
</resources>
`,
  'utf8',
);

// 4. Ensure Hindi app name ("घर का हिसाब") in strings.xml
const stringsXmlPath = path.join(androidResDir, 'values', 'strings.xml');
fs.writeFileSync(
  stringsXmlPath,
  `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">घर का हिसाब</string>
    <string name="title_activity_main">घर का हिसाब</string>
    <string name="package_name">com.gharkahisab.app</string>
    <string name="custom_url_scheme">com.gharkahisab.app</string>
</resources>
`,
  'utf8',
);

// 5. Remove any large chat screenshot files from bundled APK public assets if present
const bundledAistudioDir = path.join(
  rootDir,
  'android',
  'app',
  'src',
  'main',
  'assets',
  'public',
  'assets',
  'aistudio',
);
if (fs.existsSync(bundledAistudioDir)) {
  fs.rmSync(bundledAistudioDir, {recursive: true, force: true});
}

console.log('Android project configured with custom Ghar Ka Hisab icons, Hindi app name, and theme colors.');
