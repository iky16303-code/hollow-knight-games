
import { supabase } from './system/user.js';

const nav = `
<nav class="absolute w-full">
  <div class="flex w-full flex-between container">
    <div class="left flex">
      <div class="menu center">
        <a href="./index.html">HOME</a>
      </div>

      <div class="menu center how-to-play">
        <div>HOW TO PLAY</div>
      </div>

      <div class="menu center" id="login-menu">
        <a href="./auth.html">LOGIN</a>
      </div>

      <div class="menu center" id="account-menu" style="display:none">
        <a href="./auth.html">ACCOUNT</a>
      </div>
    </div>

    <a href="./game.html" class="play cursor-pointer center">
      <span>PLAY FOR FREE</span>
    </a>
  </div>
</nav>
`;

$('#root-nav').html(nav);

function updateNav(session) {
  $('#login-menu').toggle(!session);
  $('#account-menu').toggle(!!session);
}

async function initializeNav() {
  if (!supabase) {
    updateNav(null);
    return;
  }

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.error('Session error:', error);
    updateNav(null);
    return;
  }

  updateNav(data.session);

  supabase.auth.onAuthStateChange((event, session) => {
    updateNav(session);
  });
}

initializeNav();
