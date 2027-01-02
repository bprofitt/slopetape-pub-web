// Take the selected boots into the existing, interactive descent. The iframe
// may still be loading when someone skips the opening from a cold start.
import {playIntro} from './intro.js?v=2';

const byId=id=>document.getElementById(id);
const player=byId('player');
let pending=0;
function follow(){
  const view=player.contentDocument;
  const play=view?.getElementById('play');
  if(document.hidden||byId('mount-view').getAttribute('aria-pressed')!=='true')return;
  if(!play||play.disabled||!view.getElementById('equipment')){
    if(++pending<120)setTimeout(follow,100);
    return;
  }
  const camera=view.getElementById('camera');
  camera.value='follow';
  camera.dispatchEvent(new Event('change'));
  const seek=view.getElementById('seek');
  seek.value=106.5;
  seek.dispatchEvent(new Event('input'));
  play.click();
}
for(const button of document.querySelectorAll('[data-play-intro]')){
  button.addEventListener('click',()=>{
    const ski=byId('ski-kit').getAttribute('aria-pressed')==='true';
    byId('mount-view').click();
    const view=player.contentDocument;
    view?.querySelector('#play[aria-label="Pause"]')?.click();
    playIntro({ski,id:view?.getElementById('character')?.value,start(){
      player.scrollIntoView({block:'center',behavior:'instant'});
      pending=0;
      follow();
    }});
  });
}
