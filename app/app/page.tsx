import {getChatGPTUser} from './chatgpt-auth';
import Experience from './experience';
import { hasYaleAccess } from '../lib/access';
export const dynamic='force-dynamic';
export default async function Page(){
  const user=await getChatGPTUser();
  if(user && !hasYaleAccess(user.email)) return <main className="landing"><div className="landing-copy"><img src="/waffle-mark.svg" width="80" height="80" alt="Yale’s Next Bite waffle"/><span className="overline">Yale’s Next Bite</span><h1>A seat for the Yale community.</h1><p>Please sign in with a ChatGPT account using your @yale.edu email to open the prototype.</p><a className="button primary" href="/signout-with-chatgpt?return_to=/" target="_top">Sign out and switch accounts</a><p className="fineprint">Independent student project · Fictional test menu — not Yale offerings</p></div></main>;
  return <Experience signedIn={!!user}/>;
}
