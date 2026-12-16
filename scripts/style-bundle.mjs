import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {root} from './project.mjs';
const sources=['palette','site','workspace','motion','refinement','obsidian','chrome','live-preview'];
const css=sources.map(name=>'/* '+name+'.css */\n'+readFileSync(path.join(root,'assets/css',name+'.css'),'utf8')).join('\n');
writeFileSync(path.join(root,'assets/css/workspace-bundle.css'),css);
writeFileSync(path.join(root,'assets/css/chrome-home-bundle.css'),['palette','chrome-base','chrome','hero-scene','live-preview'].map(name=>'/* '+name+'.css */\n'+readFileSync(path.join(root,'assets/css',name+'.css'),'utf8')).join('\n'));
console.log('Bundled '+sources.length+' local stylesheets, including the shared Chrome design system.');
