# Kaydı olmayan sesler

Son kontrol: 3 Ocak 2027 (ball-run dalı). Yeni oyun Roll & Grow için **6 cümle bekliyor**; oyunun geri kalanında eksik ses yok.
Son 14 cümle (12 şarkı adı `mus_s1`-`mus_s12`, `word_apple`, `say_npopcatch`) kaydedildi ve oyuna eklendi.

Bekleyen 6 cümle `tools/voice-lines-yeni.json` listesinin sonunda hazır. Laptopta `Konusma-Uret.cmd` ile üretilir, çıkan dosya `python3 tools/embed-lines.py <dosya>` ile oyuna girer.

| Anahtar | Cümle | Nerede duyulur |
|---|---|---|
| `say_nrollgrow` | Roll and Grow! | Pop & Catch sayfasındaki Roll & Grow düğmesi |
| `say_roll` | Slide your finger, and roll into the same number! | Roll & Grow: ilk açılışta bir kez |
| `say_rollto` | Can you make your ball grow to... | Roll & Grow: her bölüm başında, ardından hedef sayı (ör. "Five.") |
| `say_rollsame` | Look for the same colour! | Roll & Grow: aynı sayıyı iki kez kaçırınca |
| `say_rolloops` | Oops! Roll around the rocks! | Roll & Grow: taşa çarpınca (en çok iki kez) |
| `say_rollwin` | Hooray! Look how big your ball is! | Roll & Grow: bölüm sonu, hedef sayıdan sonra |

Kaydedilene kadar bu cümleler sessiz geçer; sayılar (`number_1`-`number_10`) ve efektler zaten kayıtlı, oyun onlarla konuşur.

Cihaz sesi hiç kullanılmıyor: kaydı olmayan cümle sessiz geçer, oyun takılmaz. Yeni cümle eklenince buraya yazılır.
Bilerek dışarıda kalanlar: `word_a` (kitaplardaki "a", `snd_a` kaydını kullanıyor) ve `fx_applause` (eski alkış sesi `applause` çalıyor).
