const NEW={shirt:'#f72585',pants:'#2b2d42',hair:'#3b2314',name:'Mina'};
const RES={bot:1,shirt:'#3a86ff',pants:'#22313f',name:'Resolver'};
const ROOT={shirt:'#6d4c41',pants:'#2b2d42',hair:'#d9d9d9',glasses:1,name:'Root'};
const TLD={shirt:'#2bb3a3',pants:'#1b2a33',cap:'#13202c',name:'Dot Com'};
const AUTH={shirt:'#ffb703',pants:'#2b2d42',hair:'#1d1d1d',hat:'#5d4037',name:'Keeper'};

const S=[
{p:'The question',t:'A name is not an address',k:'People use names. Computers need IP addresses.',
 n:["In this town, every shop has a name, but the roads only understand numbers.","Mina wants to visit example dot com. She has no idea where it is.","Her computer needs an IP address before it can knock on the door."],
 d:()=>shop(620,300,220,'#bde0fe','example.com')+av(180,470,NEW,{in:'l'})+av(330,470,RES,{d:.3})+bub(70,130,300,'Where is example.com?')},
{t:'The helper who asks around',k:'The resolver does the asking, so your computer does not have to.',cam:'close',
 n:["So Mina asks Resolver, the town's helper.","Resolver does not own the answer. The job is to know who to ask, and to remember what they said.","Mina asks once. Resolver does all the walking."],
 d:()=>av(160,470,NEW)+av(760,470,RES,{hold:book('#ffd23f','notes')})+flow(230,390,690,390,'#f72585')+bub(560,130,320,'Leave it with me.',1)},
{p:'The walk',t:'First stop: Root',k:'Root does not know the address. It knows who looks after .com.',
 n:["With an empty notebook, Resolver starts at the top, with Root.","Root does not know where example dot com is.","But Root knows who looks after every name that ends in dot com, and points the way."],
 bt:'What Root knows',b:['Not the address of <code>example.com</code>','Who is in charge of <code>.com</code>','This answer is called a <b>referral</b>'],
 d:s=>av(120,470,RES,{in:'l'})+av(290,470,ROOT)+board(400,40,530,340,s.bt,ul(s.b))},
{t:'Second stop: Dot Com',k:'.com points to the servers in charge of example.com.',cam:'low',
 n:["Next, Resolver visits Dot Com.","Dot Com has a huge list, but still not the final address.","It names the servers in charge of example dot com. One more walk."],
 d:()=>av(150,470,RES,{in:'l'})+rack(480,'.com servers','#2bb3a3')+av(620,470,TLD)+arrow(700,380,880,380,'#ffd23f')+bub(520,120,340,'Ask the Keeper, that way.',1)},
{t:'Last stop: the Keeper',k:'The authoritative server holds the real record.',
 n:["At last, the Keeper. This one is authoritative, which means the answer comes from the source.","The Keeper opens the records and reads out the address.","The record has a name, a type, an address, and a time limit called TTL."],
 bt:'The record',b:['Name: <code>example.com</code>','Type: <code>A</code>, an IPv4 address','Address: <code>192.0.2.10</code> (made up)','TTL: <code>3600</code> seconds'],
 d:s=>av(110,470,RES)+av(230,470,AUTH)+db(340,'records','#ffb703')+board(430,40,500,360,s.bt,ul(s.b))},
{t:'The whole route',k:'Resolver, Root, .com, Keeper, then back to you.',cam:'high',
 n:["Here is the full route, from top to bottom.","Root, then Dot Com, then the Keeper. Each one is closer to the answer.","Resolver carries the address back, and Mina finally knows the way."],
 bt:'One lookup, three questions',
 d:s=>truck(200,'192.0.2.10','#3a86ff')+board(400,60,530,300,s.bt,chips(['Root','→','.com','→','Keeper'],'g')+`<p style="margin:12px 0 0">Two referrals, then one real answer.</p>`)},
{p:'The shortcut',t:'The notebook',k:'The resolver keeps the answer until its TTL runs out.',sky:'dusk',
 n:["Now the clever part. Resolver writes the answer in a notebook, called a cache.","When a neighbour asks for the same name, nobody walks anywhere.","The answer comes straight from the notebook, as long as the TTL has not run out."],
 bt:'Two kinds of visit',b2:[['Empty cache','Ask Root, Ask .com, Ask the Keeper'],['Fresh cache','Read the notebook']],
 d:s=>av(130,470,NEW)+av(290,470,RES,{hold:book('#ffd23f','cache')})+board(400,50,530,330,s.bt,`<div class="cols">${s.b2.map(([h,t])=>`<div><b>${h}</b>${ul(t.split(', '))}</div>`).join('')}</div>`)},
{t:'One hundred neighbours',k:'If 100 people ask inside one TTL, only the first needs the walk.',
 n:["Say 100 neighbours ask Resolver for the same shop within the hour.","The first one needs the full walk. The other 99 read the notebook.","That is why caching saves so much work for everyone."],
 bt:'100 lookups inside one TTL',
 d:s=>av(110,470,RES)+seats(200,60,99,'#2e9e44')+board(430,50,500,330,s.bt,bars([['From the cache',99,'#2e9e44'],['Full walk',1,'#ff4d3d']]))},
{t:'When the shop moves',k:'After a change, old answers can live until their TTL ends.',sky:'dusk',
 n:["But one day the shop moves, and the Keeper updates the record.","Resolver still has the old address, and trusts it until the TTL runs out.","So some neighbours go to the old place for a while. Nothing is broken. The note is just old."],
 d:()=>shop(30,250,200,'#e0e0e0','old address')+av(350,470,NEW,{sad:1})+gate(480,'TTL')+crate(660,'new record','#ffb703')+av(800,470,AUTH)+bub(570,120,330,'I moved it already!',1)},
{p:'Recap',t:'In this town…',night:1,k:'Names become addresses by asking down the tree, then remembering.',
 n:["So, in this town:","Resolver asks Root, then Dot Com, then the Keeper.","The first two give directions. Only the Keeper gives the real answer.","The notebook makes the next visit quick, until the TTL runs out. Now take the quiz."],
 d:()=>av(120,470,NEW,{wave:1})+av(290,470,RES,{d:.3})+av(460,470,ROOT,{d:.6})+av(630,470,TLD,{d:.2})+av(800,470,AUTH,{d:.5})+bub(230,90,500,'Ask down the tree. Remember the answer.')},
];

const Q=[
 ['What does DNS give your computer?',['A faster connection','The IP address for a name','A copy of the website','A password'],1,'People use names, and computers need an address to connect to.'],
 ['What does Root answer when asked for example.com?',['The final address','Who is in charge of .com','Nothing at all','The TTL'],1,'Root gives a referral. It points to the servers in charge of .com.'],
 ['Who holds the real record?',['The resolver','Root','The authoritative server','Your browser'],2,'Authoritative means the answer comes from the source. In the story, that is the Keeper.'],
 ['What does TTL control?',['How long an answer may be kept in a cache','How fast the website loads','How many people can visit','How long the name is'],0,'When the TTL runs out, the resolver has to ask again.'],
 ['A site moved, but some people still reach the old address. What is the likely reason?',['Root is down','An old answer is still in a cache','The name was deleted','Their computer has no IP address'],1,'A resolver may use the old answer until its TTL ends.'],
];
