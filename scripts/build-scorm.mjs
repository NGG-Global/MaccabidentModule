// Builds the course as a SCORM 2004 3rd Edition package for Cornerstone OnDemand.
//
//   node scripts/build-scorm.mjs          approved content only  -> release/maccabident-good-hands-scorm2004-v<version>.zip
//   node scripts/build-scorm.mjs --demo   DRAFT content visible  -> release/maccabident-good-hands-scorm2004-v<version>-DRAFT.zip
//
// The same code as the web build: the course finds the LMS's API_1484_11 at run time. This script only builds
// into dist-scorm/, adds imsmanifest.xml and the schema files, checks the result and zips it.
// See docs/scorm-cornerstone.md.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const demo = process.argv.includes('--demo');
const outDir = path.join(root, 'dist-scorm');
const releaseDir = path.join(root, 'release');
const schemaDir = path.join(root, 'scorm/schemas/scorm2004-3rd');

/** Cornerstone's upload limit for Maccabident; the build fails above it and warns above the second value. */
const MAX_BYTES = 2_000_000_000;
const WARN_BYTES = 1_500_000_000;
/** Stable identifiers: Cornerstone recognises a new version of the same course by the manifest identifier. */
const MANIFEST_ID = 'com.nggconsult.maccabident.good-hands';
const ORG_ID = 'ORG-GOOD-HANDS';
const ITEM_ID = 'ITEM-GOOD-HANDS';
const RESOURCE_ID = 'RES-GOOD-HANDS';
/** Files a package must not carry: other standards' descriptors, OS clutter. */
const FORBIDDEN = new Set(['tincan.xml', 'cmi5.xml', 'Thumbs.db', 'desktop.ini']);
/** Already compressed: stored as they are, which is faster and no larger. */
const STORED = new Set(['.mp4', '.mp3', '.jpg', '.jpeg', '.png', '.webp', '.woff', '.woff2', '.zip']);

const fail = (message) => {
  console.error(`\n✖ build:scorm: ${message}`);
  process.exit(1);
};
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const xml = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const course = readJson('src/content/course.json');
const version = course.courseVersion;
if (!/^\d+\.\d+\.\d+$/.test(version)) fail(`courseVersion "${version}" is not a version number`);
const zipName = `maccabident-good-hands-scorm2004-v${version}${demo ? '-DRAFT' : ''}.zip`;

// 1. Build the web app into dist-scorm/ (relative paths, as for the web).
console.log(`Building ${demo ? 'with DRAFT content (demo)' : 'approved content only'} into dist-scorm/ …`);
const vite = path.join(root, 'node_modules/vite/bin/vite.js');
execFileSync(process.execPath, [vite, 'build', '--outDir', 'dist-scorm', '--emptyOutDir'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, VITE_ALLOW_DRAFT: demo ? 'true' : 'false' },
});

// What the learner will see: a regular build hides every screen still marked DRAFT.
const screenDir = path.join(root, 'src/content/screens');
const screens = fs.readdirSync(screenDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(screenDir, f), 'utf8')));
const drafts = screens.filter((s) => s.approvalStatus !== 'APPROVED').map((s) => s.screenId);
if (!demo && drafts.length)
  console.warn(`\n⚠ ${drafts.length} of ${screens.length} screens are DRAFT and are hidden in this package (${drafts.join(', ')}). Use build:scorm:demo for a review package.\n`);

// 2. Files the package does not need: notes for developers, and robots.txt (web hosting only).
fs.rmSync(path.join(outDir, 'media/README.md'), { force: true });
fs.rmSync(path.join(outDir, 'robots.txt'), { force: true });

// 3. The SCORM 2004 3rd Edition schema files, at the root of the package.
fs.cpSync(schemaDir, outDir, { recursive: true });

// 4. Collect the files and check their names.
const walk = (dir, prefix = '') =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return walk(path.join(dir, entry.name), rel);
    return [rel];
  });
const all = walk(outDir).sort();
const problems = [];
for (const rel of all) {
  const parts = rel.split('/');
  if (parts.some((p) => p.startsWith('.') || p === '__MACOSX')) problems.push(`hidden or system file: ${rel}`);
  if (FORBIDDEN.has(parts.at(-1))) problems.push(`not a SCORM 2004 file: ${rel}`);
  if (!/^[A-Za-z0-9._\-/]+$/.test(rel)) problems.push(`file name is not plain ASCII without spaces: ${rel}`);
}
// Nothing may be loaded from outside the package: no external stylesheet, script, font or image in the HTML or CSS.
for (const rel of all.filter((f) => /\.(html|css)$/.test(f))) {
  const text = fs.readFileSync(path.join(outDir, rel), 'utf8');
  const external = text.match(/(?:src|href)\s*=\s*["']\s*(?:https?:)?\/\/[^"']+|url\(\s*["']?\s*(?:https?:)?\/\/[^)]+\)|@import\s+["']?(?:https?:)?\/\//gi);
  if (external) problems.push(`${rel} refers to an external address: ${external.slice(0, 3).join(', ')}`);
}
if (problems.length) fail(`the package would be invalid:\n  - ${problems.join('\n  - ')}`);

const schemaFiles = new Set(walk(schemaDir));
const contentFiles = all.filter((f) => !schemaFiles.has(f) && f !== 'imsmanifest.xml');
if (!contentFiles.includes('index.html')) fail('index.html is missing from the build');

// 5. imsmanifest.xml: one SCO, launched at index.html, Hebrew title in UTF-8, version in the metadata.
const title = course.title;
const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${MANIFEST_ID}" version="${xml(version)}"
          xmlns="http://www.imsglobal.org/xsd/imscp_v1p1"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_v1p3"
          xmlns:adlseq="http://www.adlnet.org/xsd/adlseq_v1p3"
          xmlns:adlnav="http://www.adlnet.org/xsd/adlnav_v1p3"
          xmlns:imsss="http://www.imsglobal.org/xsd/imsss"
          xmlns:lom="http://ltsc.ieee.org/xsd/LOM"
          xsi:schemaLocation="http://www.imsglobal.org/xsd/imscp_v1p1 imscp_v1p1.xsd
                              http://www.adlnet.org/xsd/adlcp_v1p3 adlcp_v1p3.xsd
                              http://www.adlnet.org/xsd/adlseq_v1p3 adlseq_v1p3.xsd
                              http://www.adlnet.org/xsd/adlnav_v1p3 adlnav_v1p3.xsd
                              http://www.imsglobal.org/xsd/imsss imsss_v1p0.xsd
                              http://ltsc.ieee.org/xsd/LOM lom.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>2004 3rd Edition</schemaversion>
    <lom:lom>
      <lom:general>
        <lom:identifier>
          <lom:catalog>${MANIFEST_ID}</lom:catalog>
          <lom:entry>${xml(version)}</lom:entry>
        </lom:identifier>
        <lom:title>
          <lom:string language="he">${xml(title)}</lom:string>
        </lom:title>
        <lom:language>he</lom:language>
      </lom:general>
      <lom:lifeCycle>
        <lom:version>
          <lom:string language="he">${xml(version)}${demo ? ' DRAFT' : ''}</lom:string>
        </lom:version>
      </lom:lifeCycle>
    </lom:lom>
  </metadata>
  <organizations default="${ORG_ID}">
    <organization identifier="${ORG_ID}" adlseq:objectivesGlobalToSystem="false">
      <title>${xml(title)}</title>
      <item identifier="${ITEM_ID}" identifierref="${RESOURCE_ID}" isvisible="true">
        <title>${xml(title)}</title>
        <imsss:sequencing>
          <imsss:deliveryControls completionSetByContent="true" objectiveSetByContent="true"/>
        </imsss:sequencing>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="${RESOURCE_ID}" type="webcontent" adlcp:scormType="sco" href="index.html">
${contentFiles.map((f) => `      <file href="${xml(f)}"/>`).join('\n')}
    </resource>
  </resources>
</manifest>
`;
fs.writeFileSync(path.join(outDir, 'imsmanifest.xml'), manifest, 'utf8');

// Validate the manifest against the SCORM 2004 3rd Edition schemas, all namespaces, when xmllint is installed.
const namespaces = {
  'http://www.imsglobal.org/xsd/imscp_v1p1': 'imscp_v1p1.xsd',
  'http://www.adlnet.org/xsd/adlcp_v1p3': 'adlcp_v1p3.xsd',
  'http://www.adlnet.org/xsd/adlseq_v1p3': 'adlseq_v1p3.xsd',
  'http://www.adlnet.org/xsd/adlnav_v1p3': 'adlnav_v1p3.xsd',
  'http://www.imsglobal.org/xsd/imsss': 'imsss_v1p0.xsd',
  'http://ltsc.ieee.org/xsd/LOM': 'lom.xsd',
};
const wrapperDir = fs.mkdtempSync(path.join(os.tmpdir(), 'scorm-xsd-'));
const wrapper = path.join(wrapperDir, 'all.xsd');
fs.writeFileSync(
  wrapper,
  `<?xml version="1.0" encoding="UTF-8"?>\n<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" targetNamespace="urn:scorm-validation" elementFormDefault="qualified">\n${Object.entries(namespaces)
    .map(([ns, file]) => `  <xs:import namespace="${ns}" schemaLocation="${new URL(`file://${path.join(schemaDir, file)}`).href}"/>`)
    .join('\n')}\n</xs:schema>\n`,
);
try {
  execFileSync('xmllint', ['--noout', '--schema', wrapper, path.join(outDir, 'imsmanifest.xml')], { stdio: 'pipe' });
  console.log('✔ imsmanifest.xml validates against the SCORM 2004 3rd Edition schemas');
} catch (error) {
  if (error.code === 'ENOENT') console.warn('⚠ xmllint is not installed: imsmanifest.xml was not validated against the schemas');
  else fail(`imsmanifest.xml does not validate:\n${String(error.stderr ?? error.message)}`);
} finally {
  fs.rmSync(wrapperDir, { recursive: true, force: true });
}

// 6. Zip: imsmanifest.xml and the schema files at the root, no wrapping folder.
const files = ['imsmanifest.xml', ...[...schemaFiles].sort(), ...contentFiles];
const entries = {};
for (const rel of files) {
  const data = fs.readFileSync(path.join(outDir, rel));
  entries[rel] = [new Uint8Array(data), { level: STORED.has(path.extname(rel).toLowerCase()) ? 0 : 6, mtime: new Date('2026-01-01T00:00:00Z') }];
}
const zipped = zipSync(entries);
fs.mkdirSync(releaseDir, { recursive: true });
const zipPath = path.join(releaseDir, zipName);
fs.writeFileSync(zipPath, zipped);

const bytes = zipped.length;
if (bytes > MAX_BYTES) {
  fs.rmSync(zipPath);
  fail(`the package is ${bytes.toLocaleString('en-US')} bytes, over Cornerstone's limit of ${MAX_BYTES.toLocaleString('en-US')} bytes`);
}
if (bytes > WARN_BYTES) console.warn(`⚠ The package is over ${WARN_BYTES.toLocaleString('en-US')} bytes, close to Cornerstone's limit of ${MAX_BYTES.toLocaleString('en-US')}.`);
console.log(`\n✔ ${path.relative(root, zipPath)}`);
console.log(`  ${bytes.toLocaleString('en-US')} bytes (${(bytes / 1024 / 1024).toFixed(1)} MB), ${files.length} files (${contentFiles.length} course files, ${schemaFiles.size} schema files, imsmanifest.xml)`);
