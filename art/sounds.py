#!/usr/bin/env python3
"""python3 art/sounds.py <out.html>  phone page with the prompts for new sound effects and spoken lines. File names here = keys in the game."""
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
FX1=[('fx_correct','right answer: a bright, happy two-note marimba and bell "ding-ding", going up','0.7 s'),
('fx_wrong','wrong answer: a soft, low wooden "boop-boop" going down. Kind and funny, never scary, never a buzzer','0.6 s'),
('fx_pop','a balloon popping: a round, rubbery, bouncy "pop", not a loud bang','0.4 s'),
('fx_bird','catching a little bird: a quick soft swish, then one cute happy chirp','0.8 s'),
('fx_star','winning a star: a sparkly magic chime going up, with a small twinkle at the end','1.2 s'),
('fx_finish','finishing a round: a short cheerful fanfare of ukulele, glockenspiel and hand claps with a clear happy ending','3 s'),
('fx_levelup','a new step opens: a bigger celebration with a rising harp sweep, bells and a joyful final chord','4 s'),
('fx_applause','a small group of happy children clapping and cheering "yay", warm, not a big crowd','3 s')]
FX2=[('fx_click','pressing a button: one tiny soft wooden "tick"','0.15 s'),
('fx_drop','a wooden letter tile clicking neatly into its place','0.3 s'),
('fx_drum','one hit on a friendly toy drum, round and warm','0.4 s'),
('fx_train','a small toy train: two quick puffs, then a cute short "toot toot"','1.8 s'),
('fx_page','turning a thick paper page of a picture book','0.6 s'),
('fx_bookend','the end of a story: a gentle music box phrase that slows down and finishes','3 s'),
('fx_locked','tapping something locked: a small padlock rattle with a soft "nuh-uh" wooden knock','0.5 s'),
('fx_splash','filling with colour: a soft, bubbly paint splash','0.6 s')]
C='red orange yellow green blue purple pink'.split()
SAY=[('say_praise1','Well done!'),('say_praise2','Great job!'),('say_praise3','You did it!'),('say_praise4','Fantastic!'),('say_praise5',"That's right!"),('say_praise6','You are a star!'),
('say_try1','Try again!'),('say_try2','Nearly! Have another go.'),('say_try3','Good try!'),
('say_newstep','Hooray! You opened a new step!'),('say_newbook','Look! A new book for you!'),('say_book','Choose a book!'),('say_theend','The end!'),
('say_whichsound','Which letter makes this sound?'),('say_find','Can you find...'),('say_findword','Find the word.'),
('say_train','Tap each carriage. Then join the sounds!'),('say_build','Listen. Now build the word!'),('say_read','Read the word. Then tap the picture!'),
('say_clap','How many beats? Tap the drum!'),('say_tricky','Tap a word to hear it.'),
('say_count','Tap to count. Then choose how many!'),('say_feeling','How are you feeling today?'),('say_whichfeeling','Which one feels...'),
('say_balloons','Wave your hand over the right balloon!'),('say_birds','Catch the birds with your hands!')]+[(f'color_{c}',f'Pop the {c} balloons!') for c in C]
W='aeroplane bear cow dinosaur elephant fox grapes hippo iguana jellyfish koala lion moon nest owl penguin queen rocket snail turtle unicorn vulture wombat xylophone yo-yo zebra'.split()
LET=[(f'letter_{w[0]}',f'{w[0].upper()}. {w.capitalize()}.') for w in W]
ONE='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split();TEN='twenty thirty forty fifty sixty seventy eighty ninety'.split()
def num(n): return 'one hundred' if n==100 else ONE[n-1] if n<20 else TEN[n//10-2]+('-'+ONE[n%10-1] if n%10 else '')
NUM=[(f'number_{n}',num(n).capitalize()+'.') for n in range(1,101)]
F='playful silly proud confident curious surprised calm shy hungry tired sad scared mad disgusted'.split()
REST=[(f'feeling_{f}',f.capitalize()+'.') for f in F]+[(f'word_{w}',w+'.') for w in 'pan mad bad bag blimp grand stand umbrella'.split()]
ZIP='When all are ready, put them in ONE ZIP file and give me the download link. Use exactly the file names below. Before you finish, check that every file is there and is not silent.'
def fx(l,first):
  return ("Use your sound effect generator (audio plugin) to make real, high-quality sound effects. Do not make simple beeps with code. If you have no sound effect tool in this chat, stop and tell me; do not make substitutes.\n\n"
  "They are for a learning game for a five-year-old girl. Style for all of them: warm, playful, soft toy sounds: wood, marimba, glockenspiel, small bells, ukulele. Like a gentle, good-quality children's animated film. Never harsh, scary or sudden. "
  "All sounds belong together: same room, same loudness, same musical key (C major). Original sounds only. No speech, no background music, no echo.\n\n"
  "One separate MP3 file per sound, 44.1 kHz. The sound starts right at the beginning of the file. If your tool makes longer files, play the sound once and leave the rest silent.\n\n"+ZIP+"\n\n"+"\n".join(f"{i+1}. {k}.mp3 ({d}): {t}" for i,(k,t,d) in enumerate(l)))
def vo(l,extra=''):
  return ("Use your voice generator (audio plugin) to record these short lines. If you have no voice tool in this chat, stop and tell me; do not make substitutes.\n\n"
  "Voice: one Australian woman in her thirties, a kind and cheerful kindergarten teacher talking to a five-year-old. Natural Australian English accent, very clear, a little slower than normal, smiling. Exactly the same voice, distance and loudness in every file. No music, no effects, no echo.\n"
  "Say only the words written. Do not add anything. "+extra+"\n\nOne separate MP3 file per line, 44.1 kHz, with almost no silence before and after.\n\n"+ZIP+"\n\n"+"\n".join(f'{i+1}. {k}.mp3: "{t}"' for i,(k,t) in enumerate(l)))
S=[('ses-1','Efektler 1: doğru, yanlış, balon, kuş, yıldız',FX1,fx(FX1,1)),('ses-2','Efektler 2: düğme, davul, tren, kitap',FX2,fx(FX2,0)),
('ses-3','Konuşmalar: tebrikler ve oyun yönergeleri',SAY,vo(SAY,'Lines ending in "..." go up at the end, because another word follows.')),
('ses-4','Harfler: A. Aeroplane. gibi',LET,vo(LET,'Say the NAME of the letter, a short pause, then the word. In Australia H is "aitch" and Z is "zed".')),
('ses-5','Duygular ve eksik kelimeler',REST,vo(REST,'Say each as one single word with a falling tone. All "a" sounds in pan, mad, bad, bag, grand and stand are short.')),
('ses-6','Sayılar 1–50',NUM[:50],vo(NUM[:50],'Every number with a falling tone, as if it is the only one.')),('ses-7','Sayılar 51–100',NUM[50:],vo(NUM[50:],'Every number with a falling tone, as if it is the only one.'))]
if __name__=='__main__':
  t=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'page.py'),encoding='utf8').read(); T=t[t.index("T='''")+5:t.index("'''\nopen(")]
  D=[dict(id=i,n=str(k+1),tr=tr,c=len(l),p=p,h=False) for k,(i,tr,l,p) in enumerate(S)]
  a=T.index('<ol class="how">');b=T.index('</ol>',a)
  T=T[:a]+'<ol class="how"><li>GPT ses dosyası üretmek için bir <b>ses eklentisi</b> ister. Eklentiyi kurup aynı sohbette aç.</li><li>Önce <b>1 numarayı</b> dene. Sesler hoşuna giderse diğerlerine geç.</li><li>Gelen zip dosyasını Claude\'a at.</li>'+T[b:]
  T=T.replace('Little Learners resim promptları','Little Learners ses promptları').replace('Little Learners resimleri','Little Learners sesleri').replace(' resim</small>',' ses</small>').replace('ll_art_done','ll_snd_done').replace('image prompts','sound prompts')
  open(sys.argv[1],'w',encoding='utf8').write(T.replace('__D__',json.dumps(D,ensure_ascii=False).replace('<','\\u003c')))
  print([(d['tr'],d['c'],len(d['p'])) for d in D], sum(d['c'] for d in D))
