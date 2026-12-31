// Build one same-origin module so older cached submodules cannot mix with a new release.
const fs = require('node:fs');
const path = require('node:path');
function build(root) {
 const modules = ['fox-rig','fox-seamless','rig','illustrations','spirit-art','pet-forms','pet-motion','pets-i18n','pets'];
 const parts = modules.map(name=>{
  const source = fs.readFileSync(path.join(root,'source/js/yun-'+name+'.js'),'utf8');
  const names = Array.from(source.matchAll(/^export (?:const|function) (\w+)/gm),m=>m[1]).join(',');
  const body = source.replace(/^import \{[^}]+\} from "\.\/yun-[^"]+";$/gm,'').replace(/^export (?=const |function )/gm,'');
  return names ? 'const {'+names+'}=(()=>{\n'+body+'\nreturn {'+names+'};})();' : body;
 });
 return parts.join('\n');
}
if (typeof hexo!=='undefined') hexo.extend.generator.register('pet-park-bundle',function(){
 return {path:'js/pet-park-hd-v6.js',data:build(hexo.base_dir)};
});
if (typeof module!=="undefined") module.exports=build;
