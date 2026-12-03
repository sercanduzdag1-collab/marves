// Content for the two new games. Text only, written for this fan project; no images.
//
// MYSTERY: each puzzle has four clues, vaguest first, and four answers; the first answer is the right one.
// BATTLE: two sides; the first side is the right one (the server shuffles which side shows first).
// Most Battle rounds are built from dates: release years of the films (US release) and the year each character
// first appeared in print. Pairs are only made when the years differ by at least three, so no round hangs on a month.

export const MYSTERY = [
  { k: "char", c: [
    ["Bir HYDRA deneyine gönüllü oldu.", "She volunteered for a HYDRA experiment."],
    ["Güçleri bir Sonsuzluk Taşı'yla uyandı; Pietro adında bir ikizi vardı.", "An Infinity Stone woke her powers; she had a twin named Pietro."],
    ["Bir kasabayı on yıllar boyu süren bir diziye çevirdi.", "She turned a town into a sitcom that ran through the decades."],
    ["Scarlet Witch adıyla bilinir.", "She is known as the Scarlet Witch."]],
    o: [["Wanda Maximoff", "Wanda Maximoff"], ["Agatha Harkness", "Agatha Harkness"], ["Yelena Belova", "Yelena Belova"], ["Sharon Carter", "Sharon Carter"]] },
  { k: "char", c: [
    ["Yaratıldığı gün Thor'un çekicini kaldırabildi.", "On the day he was made, he could lift Thor's hammer."],
    ["Bedeni vibranyum ve sentetik dokudan yapıldı.", "His body was built of vibranium and synthetic tissue."],
    ["Alnında bir Sonsuzluk Taşı taşıdı.", "He carried an Infinity Stone in his forehead."],
    ["Tony'nin yapay zekâsı J.A.R.V.I.S. onun bir parçası oldu.", "Tony's AI, J.A.R.V.I.S., became part of him."]],
    o: [["Vision", "Vision"], ["Ultron", "Ultron"], ["Adam Warlock", "Adam Warlock"], ["Ego", "Ego"]] },
  { k: "char", c: [
    ["Zaman Değişkenlik Kurumu (TVA) onu bir zaman ihlali yüzünden tutukladı.", "The Time Variance Authority (TVA) arrested him for a crime against time."],
    ["Bir analistle, jet-ski sohbetleriyle dost oldu.", "He became friends with an analyst who talked about jet skis."],
    ["Sonunda zaman dallarını tutan bir tahtta oturdu.", "In the end he sat on a throne holding the branches of time."],
    ["Thor'un evlatlık kardeşi; Yalanlar Tanrısı.", "Thor's adopted brother, the God of Mischief."]],
    o: [["Loki", "Loki"], ["Sylvie", "Sylvie"], ["Mobius", "Mobius"], ["He Who Remains", "He Who Remains"]] },
  { k: "char", c: [
    ["MCU'da 1917'de doğdu.", "In the MCU he was born in 1917."],
    ["Alplerde bir trenden düşüp öldüğü sanıldı.", "He was thought to have died falling from a train in the Alps."],
    ["Rusça on kelime onu itaatkâr bir suikastçıya çevirirdi.", "Ten Russian words turned him into an obedient assassin."],
    ["Metal bir kolu var; adı Kış Askeri'ydi.", "He has a metal arm; they called him the Winter Soldier."]],
    o: [["Bucky Barnes", "Bucky Barnes"], ["Steve Rogers", "Steve Rogers"], ["Sam Wilson", "Sam Wilson"], ["John Walker", "John Walker"]] },
  { k: "char", c: [
    ["Kız kardeşiyle yaptığı her dövüşü kaybetti.", "She lost every fight with her sister."],
    ["Her yenilgide bedeninin bir parçası söküldü ve makineyle değiştirildi.", "After each defeat a part of her body was replaced with machinery."],
    ["Bir zaman yolculuğunda geçmişteki kendisiyle karşılaştı.", "On a time-travel mission she met her past self."],
    ["Thanos'un evlatlık kızlarından biri.", "She is one of Thanos's adopted daughters."]],
    o: [["Nebula", "Nebula"], ["Gamora", "Gamora"], ["Mantis", "Mantis"], ["Proxima Midnight", "Proxima Midnight"]] },
  { k: "char", c: [
    ["Çocuk kaçakçılığına bulaştığı için Ravager'lardan dışlandı.", "He was cast out by the Ravagers for trafficking children."],
    ["Ego'ya teslim etmesi gereken bir çocuğu yanında büyüttü.", "Paid to deliver a boy to Ego, he raised him instead."],
    ["Uzayda öldü; cenazesine Ravager gemileri geldi.", "He died in space, and Ravager ships came to his funeral."],
    ["Islıkla yönettiği bir oku vardı.", "He had an arrow he steered by whistling."]],
    o: [["Yondu", "Yondu"], ["Kraglin", "Kraglin"], ["Stakar Ogord", "Stakar Ogord"], ["Taserface", "Taserface"]] },
  { k: "char", c: [
    ["Bir gözünü kedi sandığı bir Flerken'in tırmığı yüzünden kaybetti.", "He lost an eye to a Flerken he thought was a cat."],
    ["Avengers adını Carol Danvers'ın pilot çağrı adından aldı.", "He named the Avengers after Carol Danvers's pilot call sign."],
    ["Ölümünü sahneledi; mezar taşına Hezekiel 25:17 yazıldı.", "He faked his death; his headstone reads Ezekiel 25:17."],
    ["S.H.I.E.L.D.'in direktörüydü.", "He was the director of S.H.I.E.L.D."]],
    o: [["Nick Fury", "Nick Fury"], ["Phil Coulson", "Phil Coulson"], ["Maria Hill", "Maria Hill"], ["Alexander Pierce", "Alexander Pierce"]] },
  { k: "char", c: [
    ["Eski Kaptan Amerika kartlarını Steve'e imzalatmak istiyordu.", "He hoped Steve would sign his vintage Captain America cards."],
    ["New Mexico'da Thor'un çekicinin düştüğü kraterde nöbet tuttu.", "He stood guard over the crater in New Mexico where Thor's hammer fell."],
    ["Loki'nin asasıyla vuruldu.", "He was run through by Loki's sceptre."],
    ["Ölümü Avengers'ı bir araya getiren S.H.I.E.L.D. ajanı.", "The S.H.I.E.L.D. agent whose death brought the Avengers together."]],
    o: [["Phil Coulson", "Phil Coulson"], ["Jasper Sitwell", "Jasper Sitwell"], ["Brock Rumlow", "Brock Rumlow"], ["Everett Ross", "Everett Ross"]] },
  { k: "char", c: [
    ["Sayısız gezegene kendinden fideler ekti.", "He planted seedlings of himself on countless worlds."],
    ["Oğluna ışıktan bir topla oyun oynamayı öğretti.", "He taught his son to play catch with a ball of light."],
    ["Kendini bir Celestial olarak tanıttı; bir gezegenin ta kendisiydi.", "He called himself a Celestial; he was a living planet."],
    ["Star-Lord'un biyolojik babası.", "He is Star-Lord's biological father."]],
    o: [["Ego", "Ego"], ["Yondu", "Yondu"], ["The Collector", "The Collector"], ["The Grandmaster", "The Grandmaster"]] },
  { k: "char", c: [
    ["Babası ölünce uzun hapsinden kurtuldu.", "Her father's death set her free from a long imprisonment."],
    ["Kardeşinin çekicini tek eliyle parçaladı.", "She shattered her brother's hammer with one hand."],
    ["Skurge'ü kendine cellat yaptı.", "She made Skurge her executioner."],
    ["Ölüm Tanrıçası; Odin'in ilk çocuğu.", "The Goddess of Death; Odin's firstborn."]],
    o: [["Hela", "Hela"], ["Sif", "Sif"], ["Valkyrie", "Valkyrie"], ["Frigga", "Frigga"]] },
  { k: "char", c: [
    ["Zamanın sonundaki bir kalede yaşıyordu.", "He lived in a citadel at the end of time."],
    ["Kendi varyantları arasındaki çoklu evren savaşını o bitirdi.", "He ended the multiversal war between his own variants."],
    ["Öldürüldüğünde zaman dalları yeniden çoğaldı.", "When he was killed, the branches of time spread again."],
    ["TVA'yı kuran asıl kişi oydu.", "He was the real founder of the TVA."]],
    o: [["He Who Remains", "He Who Remains"], ["Mobius", "Mobius"], ["Ravonna Renslayer", "Ravonna Renslayer"], ["Hunter B-15", "Hunter B-15"]] },
  { k: "char", c: [
    ["S.H.I.E.L.D.'in kurucularından biri.", "She was one of the founders of S.H.I.E.L.D."],
    ["Kaptan'ın buzlara düşen uçağından gelen son sesi telsizden dinledi.", "She heard the Captain's last words on the radio as his plane went down into the ice."],
    ["What If...?'te serumu o aldı ve Captain Carter oldu.", "In What If...?, she took the serum and became Captain Carter."],
    ["Steve Rogers ona bir dans sözü vermişti.", "Steve Rogers promised her a dance."]],
    o: [["Peggy Carter", "Peggy Carter"], ["Sharon Carter", "Sharon Carter"], ["Maria Hill", "Maria Hill"], ["Natasha Romanoff", "Natasha Romanoff"]] },
  { k: "char", c: [
    ["Bir laboratuvarda Vision'ın alnındaki taşı çıkarmaya çalıştı.", "In her lab she tried to remove the stone from Vision's forehead."],
    ["Kalp şeklindeki otu yeniden yarattı.", "She recreated the heart-shaped herb."],
    ["Talokan'ın hükümdarıyla savaştı.", "She fought the ruler of Talokan."],
    ["Wakanda'nın prensesi; sonra Black Panther oldu.", "Wakanda's princess, who later became Black Panther."]],
    o: [["Shuri", "Shuri"], ["Okoye", "Okoye"], ["Nakia", "Nakia"], ["Ramonda", "Ramonda"]] },
  { k: "char", c: [
    ["Kızıl Oda'da yetiştirildi.", "She was raised in the Red Room."],
    ["Yeleğinin ceplerini övmeyi çok severdi.", "She loved to show off the pockets on her vest."],
    ["Ablasının ölümünden bir okçuyu sorumlu tuttu.", "She blamed an archer for her sister's death."],
    ["Natasha'nın 'kız kardeşi'.", "Natasha's 'little sister'."]],
    o: [["Yelena Belova", "Yelena Belova"], ["Natasha Romanoff", "Natasha Romanoff"], ["Melina Vostokoff", "Melina Vostokoff"], ["Antonia Dreykov", "Antonia Dreykov"]] },
  { k: "char", c: [
    ["Hafızasını yitirdi ve Kree için savaşan bir askere dönüştürüldü.", "She lost her memory and was made into a soldier for the Kree."],
    ["Işık hızı motorunun patlamasıyla güç kazandı.", "She gained her powers when a light-speed engine exploded."],
    ["Fury'nin çağrı cihazı ona ulaşmak içindi.", "Fury's pager was meant to reach her."],
    ["Kree'ler ona Vers adını verdi.", "The Kree called her Vers."]],
    o: [["Carol Danvers", "Carol Danvers"], ["Monica Rambeau", "Monica Rambeau"], ["Maria Rambeau", "Maria Rambeau"], ["Kamala Khan", "Kamala Khan"]] },
  { k: "char", c: [
    ["Çizgi romanlarda annesi bir büyücüydü.", "In the comics his mother was a sorceress."],
    ["Üniversitede Reed Richards'la rakipti; yüzü bir deneyde yandı.", "At university he was Reed Richards's rival; an experiment scarred his face."],
    ["Demir bir maske ve zırh taşır.", "He wears an iron mask and armour."],
    ["Latveria'nın hükümdarı; Avengers: Doomsday'in kötüsü.", "Latveria's monarch, the villain of Avengers: Doomsday."]],
    o: [["Doctor Doom", "Doctor Doom"], ["Kang", "Kang"], ["Mephisto", "Mephisto"], ["Namor", "Namor"]] },
  { k: "char", c: [
    ["Çizgi romanlarda kendi cep evrenlerini yaratabilir.", "In the comics he can create pocket universes of his own."],
    ["Galactus onu almak istedi.", "Galactus wanted to take him."],
    ["The Fantastic Four: First Steps'te dünyaya geldi.", "He is born in The Fantastic Four: First Steps."],
    ["Reed ve Sue'nun oğlu.", "Reed and Sue's son."]],
    o: [["Franklin Richards", "Franklin Richards"], ["Valeria Richards", "Valeria Richards"], ["Johnny Storm", "Johnny Storm"], ["Ben Grimm", "Ben Grimm"]] },
  { k: "char", c: [
    ["Jet-ski'lere hayrandır.", "He is in love with jet skis."],
    ["TVA'da analist olarak çalışır.", "He works as an analyst at the TVA."],
    ["Dünya'da Don adıyla, iki oğluyla yaşadığı unutulmuş bir hayatı vardı.", "He had a forgotten life on Earth as Don, with two sons."],
    ["Bir Loki'nin en yakın dostu oldu.", "He became a Loki's closest friend."]],
    o: [["Mobius", "Mobius"], ["Hunter B-15", "Hunter B-15"], ["Casey", "Casey"], ["Ouroboros (O.B.)", "Ouroboros (O.B.)"]] },

  { k: "film", c: [
    ["Üç yeni helikariyer ile kurulan Insight Projesi.", "Project Insight, built around three new helicarriers."],
    ["Ajanlarla dolu bir asansörde dövüş yaşanır.", "A fight breaks out in a lift full of agents."],
    ["HYDRA'nın S.H.I.E.L.D.'in içinde gizlendiği ortaya çıkar.", "HYDRA is found hiding inside S.H.I.E.L.D."],
    ["Kaptan'ın eski dostu karşısına düşman olarak çıkar.", "The Captain's old friend comes back as his enemy."]],
    o: [["Captain America: The Winter Soldier", "Captain America: The Winter Soldier"], ["Captain America: Civil War", "Captain America: Civil War"], ["Captain America: The First Avenger", "Captain America: The First Avenger"], ["Avengers: Age of Ultron", "Avengers: Age of Ultron"]] },
  { k: "film", c: [
    ["Bir hapishane kaçışında Rocket şaka olsun diye birinin protez bacağını ister.", "In a prison break, Rocket asks for a man's prosthetic leg as a joke."],
    ["Kahramanlar Xandar'ı kurtarır.", "The heroes save Xandar."],
    ["Bir dans yarışması kötünün dikkatini dağıtır.", "A dance-off distracts the villain."],
    ["'Awesome Mix Vol. 1' adlı bir kaset.", "A tape called 'Awesome Mix Vol. 1'."]],
    o: [["Guardians of the Galaxy", "Guardians of the Galaxy"], ["Guardians of the Galaxy Vol. 2", "Guardians of the Galaxy Vol. 2"], ["Thor: Ragnarok", "Thor: Ragnarok"], ["Captain Marvel", "Captain Marvel"]] },
  { k: "film", c: [
    ["Bir gladyatör arenası.", "A gladiator arena."],
    ["Thor arenadaki rakibi için 'İş yerinden arkadaşım!' der.", "Thor calls his arena opponent 'a friend from work'."],
    ["Gökteki solucan deliklerinden çöp yağan bir gezegen.", "A planet where junk rains down through wormholes in the sky."],
    ["Asgard halkı, yok olan yurdunu bir gemiyle terk eder.", "The people of Asgard flee their destroyed home on a ship."]],
    o: [["Thor: Ragnarok", "Thor: Ragnarok"], ["Thor: The Dark World", "Thor: The Dark World"], ["Thor: Love and Thunder", "Thor: Love and Thunder"], ["Thor", "Thor"]] },
  { k: "film", c: [
    ["Film, Asgard gemisinden gelen bir imdat çağrısıyla açılır.", "The film opens with a distress call from an Asgardian ship."],
    ["Wakanda'da büyük bir savaş olur.", "A great battle is fought in Wakanda."],
    ["Kötü, filmin sonunda bir kulübeden gün doğumunu izler.", "At the end the villain watches the sun rise from a hut."],
    ["Thanos'un parmak şıklatmasıyla evrenin yarısı yok olur.", "Thanos snaps his fingers and half of all life vanishes."]],
    o: [["Avengers: Infinity War", "Avengers: Infinity War"], ["Avengers: Endgame", "Avengers: Endgame"], ["Avengers: Age of Ultron", "Avengers: Age of Ultron"], ["Captain America: Civil War", "Captain America: Civil War"]] },
  { k: "film", c: [
    ["Bir feribot ikiye bölünür.", "A ferry is split in two."],
    ["Bir okul gezisinde Washington Anıtı'nın asansörü kurtarılır.", "On a school trip, a lift in the Washington Monument has to be saved."],
    ["Kötü, kahramanın randevusunun babası çıkar.", "The villain turns out to be the father of the hero's date."],
    ["Tony Stark'ın verdiği kostümde bir yapay zekâ vardır.", "The suit Tony Stark gave him has an AI inside."]],
    o: [["Spider-Man: Homecoming", "Spider-Man: Homecoming"], ["Spider-Man: Far From Home", "Spider-Man: Far From Home"], ["Spider-Man: No Way Home", "Spider-Man: No Way Home"], ["Captain America: Civil War", "Captain America: Civil War"]] },
  { k: "film", c: [
    ["Bir otobüste dövüş geçer.", "A fight on a bus."],
    ["Bin yıldan uzun yaşamış bir adamın kurduğu bir örgüt.", "A secret army run by a man over a thousand years old."],
    ["Ta Lo adlı gizli bir köy.", "A hidden village called Ta Lo."],
    ["Babasının on güçlü halkası.", "His father's ten powerful rings."]],
    o: [["Shang-Chi and the Legend of the Ten Rings", "Shang-Chi and the Legend of the Ten Rings"], ["Eternals", "Eternals"], ["Black Panther", "Black Panther"], ["Doctor Strange", "Doctor Strange"]] },
  { k: "film", c: [
    ["Kahramanlar 7.000 yıl önce Dünya'ya geldi.", "The heroes came to Earth 7,000 years ago."],
    ["Dünya'nın içinde bir varlık doğmak üzere.", "Something is about to be born inside the Earth."],
    ["Bir grup ölümsüz, Deviant'larla savaşır.", "A group of immortals fights the Deviants."],
    ["Doğmak üzere olan Celestial'ın adı Tiamut.", "The Celestial about to be born is called Tiamut."]],
    o: [["Eternals", "Eternals"], ["Captain Marvel", "Captain Marvel"], ["Guardians of the Galaxy Vol. 3", "Guardians of the Galaxy Vol. 3"], ["The Marvels", "The Marvels"]] },
  { k: "film", c: [
    ["1960'ları andıran retro-fütüristik bir dünyada geçer.", "It is set in a retro-futuristic world that looks like the 1960s."],
    ["Gezegen yiyen bir varlık Dünya'ya gelir.", "A being who eats planets comes to Earth."],
    ["Habercisi Shalla-Bal adında bir kadındır.", "His herald is a woman named Shalla-Bal."],
    ["Earth-828'de geçer.", "It takes place on Earth-828."]],
    o: [["The Fantastic Four: First Steps", "The Fantastic Four: First Steps"], ["Thunderbolts*", "Thunderbolts*"], ["The Marvels", "The Marvels"], ["Captain America: Brave New World", "Captain America: Brave New World"]] },
  { k: "film", c: [
    ["Birbirini öldürsünler diye aynı gizli kasaya gönderilen ajanlar.", "Agents sent into the same secret vault so they would kill each other."],
    ["Void adlı karanlık bir güç insanları gölgeye çevirir.", "A dark power called the Void turns people into shadows."],
    ["Planın arkasında Valentina vardır.", "Valentina is behind the plan."],
    ["Sonunda takımın adı 'New Avengers' olur.", "By the end the team is called the 'New Avengers'."]],
    o: [["Thunderbolts*", "Thunderbolts*"], ["Captain America: Brave New World", "Captain America: Brave New World"], ["Black Widow", "Black Widow"], ["The Marvels", "The Marvels"]] },
  { k: "film", c: [
    ["TVA, bir 'çapa varlığın' ölümünden söz eder.", "The TVA talks about the death of an 'anchor being'."],
    ["Cassandra Nova adlı bir kötü.", "A villain named Cassandra Nova."],
    ["Boşlukta terk edilmiş kahramanlar.", "Forgotten heroes stranded in the Void."],
    ["Paralı bir asker, en kötü Wolverine varyantını bulur.", "A mercenary tracks down the worst Wolverine variant."]],
    o: [["Deadpool & Wolverine", "Deadpool & Wolverine"], ["Deadpool 2", "Deadpool 2"], ["Logan", "Logan"], ["Loki (2. sezon)", "Loki (season 2)"]] },

  { k: "event", c: [
    ["117 ülke onayladı.", "117 countries approved it."],
    ["Lagos'taki bir patlama tetikledi.", "An explosion in Lagos set it off."],
    ["Kahramanları iki tarafa böldü.", "It split the heroes into two sides."],
    ["Kahramanları BM denetimine bağladı.", "It put the heroes under United Nations control."]],
    o: [["Sokovya Anlaşmaları", "The Sokovia Accords"], ["Insight Projesi", "Project Insight"], ["Avengers Girişimi", "The Avengers Initiative"], ["Pegasus Projesi", "Project Pegasus"]] },
  { k: "event", c: [
    ["Stark Kulesi'nin tepesinde bir geçit açıldı.", "A portal opened above Stark Tower."],
    ["Uzaydan bir ordu aktı.", "An army poured in from space."],
    ["Bir nükleer füze geçitten geri yollandı.", "A nuclear missile was sent back through the gateway."],
    ["Avengers ilk kez birlikte savaştı.", "The Avengers fought together for the first time."]],
    o: [["New York Savaşı", "The Battle of New York"], ["Sokovya Savaşı", "The Battle of Sokovia"], ["Dünya Savaşı (Endgame)", "The Battle of Earth (Endgame)"], ["Wakanda Savaşı", "The Battle of Wakanda"]] },
  { k: "event", c: [
    ["Birkaç farklı yıla gidildi.", "They travelled to several different years."],
    ["Kuantum âleminden geçerek yapıldı.", "It was done through the quantum realm."],
    ["Bir ekip 1970'te New Jersey'deki bir askerî üsse gitti.", "One team went to an army base in New Jersey in 1970."],
    ["Amaç taşları Thanos'tan önce toplamaktı.", "The aim was to gather the stones before Thanos did."]],
    o: [["Zaman Soygunu", "The Time Heist"], ["Pegasus Projesi", "Project Pegasus"], ["Nexus olayı", "A Nexus event"], ["Yakınsama", "The Convergence"]] },
  { k: "event", c: [
    ["Darkhold adlı kitabın kötüye kullanımıyla tetiklenebilir.", "Misusing a book called the Darkhold can set it off."],
    ["Bir Strange varyantının evreni bunun yüzünden yok oldu.", "A variant Strange's universe was destroyed by it."],
    ["Clea, Strange'den bunu düzeltmesi için yardım ister.", "Clea asks Strange to help fix it."],
    ["İki evrenin çarpışıp birbirini yok etmesi.", "Two universes colliding and destroying each other."]],
    o: [["Yıkım (Incursion)", "An incursion"], ["Nexus olayı", "A Nexus event"], ["Yakınsama", "The Convergence"], ["Blip", "The Blip"]] },
  { k: "event", c: [
    ["Beş bin yılda bir yaşanır.", "It happens once every five thousand years."],
    ["Dokuz Diyar hizaya girer.", "The Nine Realms line up."],
    ["Kara Elfler bunu bekledi.", "The Dark Elves waited for it."],
    ["Son savaş Londra'nın Greenwich semtinde geçti.", "The final fight took place in Greenwich, London."]],
    o: [["Yakınsama", "The Convergence"], ["Ragnarok", "Ragnarok"], ["Yıkım (Incursion)", "An incursion"], ["Şıklatma", "The Snap"]] },
  { k: "event", c: [
    ["Hiç olmaması gereken bir an zamanı dallandırır.", "A moment that was never meant to happen branches time."],
    ["TVA bu dalları budar.", "The TVA prunes these branches."],
    ["Tesseract'la kaçan bir Loki de böyle sayıldı.", "A Loki who escaped with the Tesseract counted as one."],
    ["Kutsal Zaman Çizgisi'nden sapma.", "A deviation from the Sacred Timeline."]],
    o: [["Nexus olayı", "A Nexus event"], ["Yıkım (Incursion)", "An incursion"], ["Blip", "The Blip"], ["Yakınsama", "The Convergence"]] },
  { k: "place", c: [
    ["S.W.O.R.D. altıgen desenli bir enerji bariyerini inceledi.", "S.W.O.R.D. studied an energy barrier with a hexagon pattern."],
    ["İçerideki herkes bir rol oynuyordu.", "Everyone inside was playing a part."],
    ["Her bölüm farklı bir on yılın dizilerine benziyordu.", "Each episode looked like a sitcom from a different decade."],
    ["New Jersey'de bir kasaba.", "A town in New Jersey."]],
    o: [["Westview", "Westview"], ["Sokovya", "Sokovia"], ["Puente Antiguo", "Puente Antiguo"], ["Kamar-Taj", "Kamar-Taj"]] },

  { k: "place", c: [
    ["Evrende kaybolan şeyler buraya düşer.", "Things lost in the universe end up here."],
    ["Bir Büyük Usta yönetir.", "A Grandmaster rules it."],
    ["Hulk burada iki yıl yenilmez şampiyon oldu.", "Hulk was its unbeaten champion for two years."],
    ["Thor burada gladyatör olarak satıldı.", "Thor was sold here as a gladiator."]],
    o: [["Sakaar", "Sakaar"], ["Knowhere", "Knowhere"], ["Xandar", "Xandar"], ["Contraxia", "Contraxia"]] },
  { k: "place", c: [
    ["Bir madencilik kolonisi.", "A mining colony."],
    ["Koleksiyoncu'nun müzesi buradaydı.", "The Collector's museum was here."],
    ["Guardians bir süre burayı yurt edindi.", "The Guardians made it their home for a while."],
    ["Dev bir varlığın kesik başı.", "The severed head of a giant being."]],
    o: [["Knowhere", "Knowhere"], ["Sakaar", "Sakaar"], ["Morag", "Morag"], ["Vormir", "Vormir"]] },
  { k: "place", c: [
    ["Bir bekçi burada gelenleri bekler.", "A keeper waits here for whoever comes."],
    ["Buradan bir şey almanın bedeli sevilen bir candır.", "What you take here costs the life of someone you love."],
    ["Gamora burada öldü.", "Gamora died here."],
    ["Ruh Taşı'nın yeri.", "The home of the Soul Stone."]],
    o: [["Vormir", "Vormir"], ["Morag", "Morag"], ["Titan", "Titan"], ["Nidavellir", "Nidavellir"]] },
  { k: "place", c: [
    ["Bir nötron yıldızının enerjisiyle çalışan dev bir demirhane.", "A giant forge powered by a neutron star."],
    ["Burada kalan son cüce Eitri'ydi.", "Eitri was the last dwarf left here."],
    ["Stormbreaker burada döküldü.", "Stormbreaker was forged here."],
    ["Thanos'un eldiveni de burada yapıldı.", "Thanos's gauntlet was made here too."]],
    o: [["Nidavellir", "Nidavellir"], ["Vanaheim", "Vanaheim"], ["Sakaar", "Sakaar"], ["Titan", "Titan"]] },
  { k: "place", c: [
    ["Denizin derinliklerinde saklı bir krallık.", "A kingdom hidden deep beneath the sea."],
    ["Halkı, suya uyum sağlamış Mayaların torunlarıdır.", "Its people descend from Maya who adapted to the sea."],
    ["Vibranyum burada da bulunur.", "Vibranium is found here too."],
    ["Namor'un krallığı.", "Namor's kingdom."]],
    o: [["Talokan", "Talokan"], ["Atlantis", "Atlantis"], ["Wakanda", "Wakanda"], ["Ta Lo", "Ta Lo"]] },

  // Added later: keys follow the list order, so new puzzles always go at the end.
  { k: "char", c: [
    ["Yüksek Evrimci'nin deneylerinden biri olarak yaratıldı.", "He was created as one of the High Evolutionary's experiments."],
    ["Lylla, Teefs ve Floor adlı ilk dostlarını kaybetti.", "He lost his first friends, Lylla, Teefs and Floor."],
    ["Groot'un en yakın arkadaşı.", "Groot's best friend."],
    ["Ona rakun dendiğinde çok sinirlenir.", "He hates being called a raccoon."]],
    o: [["Rocket", "Rocket"], ["Cosmo", "Cosmo"], ["Drax", "Drax"], ["Kraglin", "Kraglin"]] },
  { k: "char", c: [
    ["Gezegeni aşırı nüfus yüzünden çöktü.", "His home world collapsed from overpopulation."],
    ["Evrenin dengesi için canlıların yarısının yok olması gerektiğine inandı.", "He believed half of all life had to go to bring balance."],
    ["Gamora'yı evlat edindi.", "He adopted Gamora."],
    ["Altı Sonsuzluk Taşı'nı bir eldivende topladı.", "He gathered all six Infinity Stones in a gauntlet."]],
    o: [["Thanos", "Thanos"], ["Ronan", "Ronan"], ["Ebony Maw", "Ebony Maw"], ["Kang", "Kang"]] },
  { k: "char", c: [
    ["Busan'da bir arabanın üstünde mızrakla savaştı.", "In Busan she fought on top of a car with a spear."],
    ["Bir görevde peruk takmaktan şikâyet etti.", "On a mission she complained about wearing a wig."],
    ["Silahları 'çok ilkel' bulur.", "She finds guns 'so primitive'."],
    ["Wakanda'nın kraliyet muhafızı Dora Milaje'nin generali.", "General of the Dora Milaje, Wakanda's royal guard."]],
    o: [["Okoye", "Okoye"], ["Nakia", "Nakia"], ["Ayo", "Ayo"], ["Shuri", "Shuri"]] },
  { k: "char", c: [
    ["Oakland'da büyüdü.", "He grew up in Oakland."],
    ["Vücudundaki her iz, öldürdüğü birini simgeler.", "Every scar on his body stands for someone he killed."],
    ["Babası N'Jobu'ydu; asıl adı N'Jadaka.", "His father was N'Jobu; his birth name is N'Jadaka."],
    ["Wakanda tahtı için T'Challa'ya meydan okudu.", "He challenged T'Challa for the throne of Wakanda."]],
    o: [["Erik Killmonger", "Erik Killmonger"], ["M'Baku", "M'Baku"], ["Ulysses Klaue", "Ulysses Klaue"], ["W'Kabi", "W'Kabi"]] },
  { k: "char", c: [
    ["Bir yeraltı dövüş kulübünde Abomination'la dövüştü.", "He fought Abomination in an underground fight club."],
    ["Kamar-Taj'ın kütüphanesini korudu.", "He guarded the library at Kamar-Taj."],
    ["Strange yokken Yüce Büyücü oldu.", "He became Sorcerer Supreme while Strange was gone."],
    ["Doctor Strange'in en yakın dostu ve büyücü arkadaşı.", "Doctor Strange's closest friend and fellow sorcerer."]],
    o: [["Wong", "Wong"], ["Mordo", "Mordo"], ["The Ancient One", "The Ancient One"], ["Kaecilius", "Kaecilius"]] },
  { k: "char", c: [
    ["Çocukken New York Savaşı'nda bir kahramanın bir binadan atladığını gördü.", "As a child she saw a hero leap from a building in the Battle of New York."],
    ["Annesi Eleanor bir suç örgütüyle iş yapıyordu.", "Her mother Eleanor did business with a crime boss."],
    ["Lucky adında tek gözlü bir köpeği sahiplendi.", "She adopted a one-eyed dog named Lucky."],
    ["Clint Barton'ın çırağı olan genç okçu.", "The young archer who became Clint Barton's protégée."]],
    o: [["Kate Bishop", "Kate Bishop"], ["Yelena Belova", "Yelena Belova"], ["Maya Lopez", "Maya Lopez"], ["Cassie Lang", "Cassie Lang"]] },
  { k: "char", c: [
    ["Bir destek grubunda savaştan dönen askerlere yardım etti.", "He helped returning soldiers at a support group."],
    ["Redwing adlı bir drone kullanır.", "He flies with a drone called Redwing."],
    ["Kendisine verilen kalkanı önce bir müzeye bağışladı.", "He first gave the shield he was handed to a museum."],
    ["Falcon iken yeni Kaptan Amerika oldu.", "Once the Falcon, he became the new Captain America."]],
    o: [["Sam Wilson", "Sam Wilson"], ["Bucky Barnes", "Bucky Barnes"], ["John Walker", "John Walker"], ["Isaiah Bradley", "Isaiah Bradley"]] },
  { k: "char", c: [
    ["Savaşçı kız kardeşlerini Hela'ya karşı bir savaşta kaybetti.", "She lost her warrior sisters in a battle against Hela."],
    ["Sakaar'da 'Çöp Toplayıcı 142' olarak çalıştı.", "On Sakaar she worked as 'Scrapper 142'."],
    ["Thor'u gladyatör olarak Büyük Usta'ya sattı.", "She sold Thor to the Grandmaster as a gladiator."],
    ["New Asgard'ın kralı oldu.", "She became the king of New Asgard."]],
    o: [["Valkyrie", "Valkyrie"], ["Sif", "Sif"], ["Hela", "Hela"], ["Jane Foster", "Jane Foster"]] },
  { k: "char", c: [
    ["Bir asanın taşındaki zekâdan doğdu.", "He was born from the mind inside a sceptre's gem."],
    ["'Hiç ipim yok' diye bir şarkı mırıldandı.", "He sang 'I've got no strings'."],
    ["Bütün bir şehri gökyüzüne kaldırdı.", "He lifted an entire city into the sky."],
    ["Tony Stark'ın barışı korusun diye yarattığı yapay zekâ.", "The AI Tony Stark built to keep the peace."]],
    o: [["Ultron", "Ultron"], ["Vision", "Vision"], ["J.A.R.V.I.S.", "J.A.R.V.I.S."], ["Arnim Zola", "Arnim Zola"]] },
  { k: "char", c: [
    ["Avengers hakkında hayran videoları çekiyordu.", "She made fan videos about the Avengers."],
    ["Büyükannesinden gelen bir bilezik güçlerini uyandırdı.", "A bangle sent by her grandmother woke her powers."],
    ["Jersey City'de yaşar.", "She lives in Jersey City."],
    ["Ms. Marvel adıyla bilinir.", "She is known as Ms. Marvel."]],
    o: [["Kamala Khan", "Kamala Khan"], ["Kate Bishop", "Kate Bishop"], ["America Chavez", "America Chavez"], ["Riri Williams", "Riri Williams"]] },
  { k: "char", c: [
    ["İki annesini çocukken başka bir evrene kaybetti.", "As a child she lost her two mothers to another universe."],
    ["Wanda onun gücünü ele geçirmek istedi.", "Wanda wanted to take her power."],
    ["Yıldız şeklinde portallarla evrenler arasında geçer.", "She crosses universes through star-shaped portals."],
    ["Multiverse of Madness'ta Doctor Strange'le birlikte kaçar.", "She goes on the run with Doctor Strange in Multiverse of Madness."]],
    o: [["America Chavez", "America Chavez"], ["Kamala Khan", "Kamala Khan"], ["Cassie Lang", "Cassie Lang"], ["Kate Bishop", "Kate Bishop"]] },

  { k: "film", c: [
    ["Bir silah üreticisinin Afganistan'da kaçırılmasıyla başlar.", "It begins with an arms maker kidnapped in Afghanistan."],
    ["Bir mağarada hurdalardan bir zırh yapılır.", "A suit of armour is built from scrap in a cave."],
    ["Kötü, şirketin ortağı Obadiah Stane'dir.", "The villain is the company partner, Obadiah Stane."],
    ["'Ben Iron Man'im' cümlesiyle biter.", "It ends with the words 'I am Iron Man'."]],
    o: [["Iron Man", "Iron Man"], ["Iron Man 2", "Iron Man 2"], ["Iron Man 3", "Iron Man 3"], ["The Incredible Hulk", "The Incredible Hulk"]] },
  { k: "film", c: [
    ["Bir şelalede taht için düello yapılır.", "A duel for the throne takes place at a waterfall."],
    ["Güney Kore'de bir kumarhanede çatışma çıkar.", "A fight breaks out in a casino in South Korea."],
    ["Kötü, Oakland'da büyümüş bir kuzendir.", "The villain is a cousin who grew up in Oakland."],
    ["T'Challa Wakanda'yı dünyaya açmaya karar verir.", "T'Challa decides to open Wakanda to the world."]],
    o: [["Black Panther", "Black Panther"], ["Black Panther: Wakanda Forever", "Black Panther: Wakanda Forever"], ["Captain America: Civil War", "Captain America: Civil War"], ["Avengers: Infinity War", "Avengers: Infinity War"]] },
  { k: "film", c: [
    ["Hikâye beş yıl ileri atlar.", "The story jumps five years ahead."],
    ["Bir fare, kuantum tünelini yeniden çalıştırır.", "A rat switches the quantum tunnel back on."],
    ["Kahramanlar 2012 New York'una geri döner.", "The heroes go back to New York in 2012."],
    ["Tony Stark taşlarla parmaklarını şıklatır.", "Tony Stark snaps his fingers with the stones."]],
    o: [["Avengers: Endgame", "Avengers: Endgame"], ["Avengers: Infinity War", "Avengers: Infinity War"], ["Ant-Man and the Wasp", "Ant-Man and the Wasp"], ["Avengers: Age of Ultron", "Avengers: Age of Ultron"]] },
  { k: "film", c: [
    ["Bir araba kazası bir cerrahın ellerini mahveder.", "A car crash ruins a surgeon's hands."],
    ["Çare ararken Nepal'e gider.", "Looking for a cure, he travels to Nepal."],
    ["Hong Kong'da zaman geri sarılarak savaşılır.", "A battle in Hong Kong is fought with time running backwards."],
    ["'Dormammu, pazarlık yapmaya geldim.'", "'Dormammu, I've come to bargain.'"]],
    o: [["Doctor Strange", "Doctor Strange"], ["Doctor Strange in the Multiverse of Madness", "Doctor Strange in the Multiverse of Madness"], ["Spider-Man: No Way Home", "Spider-Man: No Way Home"], ["Shang-Chi and the Legend of the Ten Rings", "Shang-Chi and the Legend of the Ten Rings"]] },
  { k: "film", c: [
    ["Bir büyü ters gider.", "A spell goes wrong."],
    ["Başka evrenlerden tanıdık kötüler gelir.", "Familiar villains arrive from other universes."],
    ["Üç Örümcek Adam yan yana savaşır.", "Three Spider-Men fight side by side."],
    ["Sonunda herkes Peter Parker'ı unutur.", "In the end everyone forgets Peter Parker."]],
    o: [["Spider-Man: No Way Home", "Spider-Man: No Way Home"], ["Spider-Man: Far From Home", "Spider-Man: Far From Home"], ["Spider-Man: Homecoming", "Spider-Man: Homecoming"], ["Doctor Strange in the Multiverse of Madness", "Doctor Strange in the Multiverse of Madness"]] },
  { k: "film", c: [
    ["1990'larda geçer.", "It is set in the 1990s."],
    ["Kahraman, gökten bir video kiralama dükkânının çatısına düşer.", "The hero crashes through the roof of a video rental store."],
    ["Şekil değiştiren Skrull'lar sanıldığı gibi kötü değildir.", "The shape-shifting Skrulls are not the villains they seemed."],
    ["Nick Fury gözünü bu filmde kaybeder.", "Nick Fury loses his eye in this film."]],
    o: [["Captain Marvel", "Captain Marvel"], ["The Marvels", "The Marvels"], ["Guardians of the Galaxy", "Guardians of the Galaxy"], ["Eternals", "Eternals"]] },
  { k: "film", c: [
    ["Celestial Adası'nda bulunan yeni bir metal dünyayı germeye başlar.", "A new metal found on Celestial Island puts the world on edge."],
    ["Kötü, Samuel Sterns adlı bir bilim insanıdır.", "The villain is a scientist named Samuel Sterns."],
    ["ABD Başkanı kırmızı bir canavara dönüşür.", "The US President turns into a red monster."],
    ["Sam Wilson'ın Kaptan Amerika olarak ilk filmi.", "Sam Wilson's first film as Captain America."]],
    o: [["Captain America: Brave New World", "Captain America: Brave New World"], ["Thunderbolts*", "Thunderbolts*"], ["Captain America: Civil War", "Captain America: Civil War"], ["The Incredible Hulk", "The Incredible Hulk"]] },

  { k: "event", c: [
    ["Geri dönenler için aradan geçen beş yıl hiç yaşanmamış gibiydi.", "For those who came back, the five years in between never happened."],
    ["Bir okulda bazı öğrenciler, arkadaşlarından beş yaş büyük kaldı.", "At one school, some pupils ended up five years older than their friends."],
    ["Hulk'un şıklatmasıyla sona erdi.", "It ended with the Hulk's snap."],
    ["Canlıların yarısının beş yıl ortadan kaybolmasına verilen ad.", "The name for half of all life vanishing for five years."]],
    o: [["Blip", "The Blip"], ["Şıklatma", "The Snap"], ["Nexus olayı", "A Nexus event"], ["Yakınsama", "The Convergence"]] },
  { k: "event", c: [
    ["Sivilleri bir helikariyer tahliye etti.", "A helicarrier took the civilians to safety."],
    ["Hızlı bir koşucu, bir okçuyu kurtarırken öldü.", "A speedster died saving an archer."],
    ["Bütün bir şehir gökyüzüne kaldırıldı.", "A whole city was lifted into the sky."],
    ["Avengers'ın Ultron'a karşı son savaşı.", "The Avengers' final battle against Ultron."]],
    o: [["Sokovya Savaşı", "The Battle of Sokovia"], ["New York Savaşı", "The Battle of New York"], ["Wakanda Savaşı", "The Battle of Wakanda"], ["Dünya Savaşı (Endgame)", "The Battle of Earth (Endgame)"]] },

  { k: "place", c: [
    ["Kütüphanesinde yasak büyü kitapları saklanır.", "Forbidden books of magic are kept in its library."],
    ["Antik Kişi burada ders verir.", "The Ancient One teaches here."],
    ["Katmandu'dadır.", "It is in Kathmandu."],
    ["Doctor Strange'in büyücülüğü öğrendiği yer.", "Where Doctor Strange learned the mystic arts."]],
    o: [["Kamar-Taj", "Kamar-Taj"], ["Sanctum Sanctorum", "Sanctum Sanctorum"], ["Ta Lo", "Ta Lo"], ["K'un-Lun", "K'un-Lun"]] },
  { k: "place", c: [
    ["Bir zamanlar güzel bir dünyaydı.", "It was once a beautiful world."],
    ["Aşırı nüfus yüzünden çöktü.", "It collapsed from overpopulation."],
    ["Iron Man, Doctor Strange ve Spider-Man burada Thanos'la savaştı.", "Iron Man, Doctor Strange and Spider-Man fought Thanos here."],
    ["Thanos'un doğduğu gezegen.", "The planet where Thanos was born."]],
    o: [["Titan", "Titan"], ["Vormir", "Vormir"], ["Xandar", "Xandar"], ["Sakaar", "Sakaar"]] },
  { k: "place", c: [
    ["Burada zaman farklı akar.", "Time flows differently here."],
    ["Janet van Dyne burada 30 yıl mahsur kaldı.", "Janet van Dyne was trapped here for 30 years."],
    ["Kang burada sürgündeydi.", "Kang was exiled here."],
    ["Ant-Man küçülerek girdiği atom altı boyut.", "The subatomic dimension Ant-Man reaches by shrinking."]],
    o: [["Kuantum Âlemi", "The Quantum Realm"], ["Karanlık Boyut", "The Dark Dimension"], ["Astral Düzlem", "The Astral Plane"], ["Boşluk (Void)", "The Void"]] },
];

// Release years (US): the films.
export const FILMS = [
  ["Iron Man", 2008], ["Iron Man 2", 2010], ["Thor", 2011], ["Captain America: The First Avenger", 2011], ["The Avengers", 2012],
  ["Iron Man 3", 2013], ["Thor: The Dark World", 2013], ["Captain America: The Winter Soldier", 2014], ["Guardians of the Galaxy", 2014],
  ["Avengers: Age of Ultron", 2015], ["Ant-Man", 2015], ["Captain America: Civil War", 2016], ["Doctor Strange", 2016],
  ["Guardians of the Galaxy Vol. 2", 2017], ["Spider-Man: Homecoming", 2017], ["Thor: Ragnarok", 2017], ["Black Panther", 2018],
  ["Avengers: Infinity War", 2018], ["Ant-Man and the Wasp", 2018], ["Captain Marvel", 2019], ["Avengers: Endgame", 2019],
  ["Spider-Man: Far From Home", 2019], ["Black Widow", 2021], ["Shang-Chi and the Legend of the Ten Rings", 2021], ["Eternals", 2021],
  ["Spider-Man: No Way Home", 2021], ["Doctor Strange in the Multiverse of Madness", 2022], ["Thor: Love and Thunder", 2022],
  ["Black Panther: Wakanda Forever", 2022], ["Ant-Man and the Wasp: Quantumania", 2023], ["Guardians of the Galaxy Vol. 3", 2023],
  ["The Marvels", 2023], ["Deadpool & Wolverine", 2024], ["Captain America: Brave New World", 2025], ["Thunderbolts*", 2025],
  ["The Fantastic Four: First Steps", 2025],
];

// The year each character first appeared in a comic (cover date).
export const DEBUTS = [
  ["Namor", 1939], ["Captain America", 1941], ["Bucky Barnes", 1941], ["Groot", 1960], ["Fantastic Four", 1961],
  ["Hulk", 1962], ["Thor", 1962], ["Spider-Man", 1962], ["Doctor Doom", 1962], ["Iron Man", 1963], ["Doctor Strange", 1963],
  ["X-Men", 1963], ["Magneto", 1963], ["Nick Fury", 1963], ["Black Widow", 1964], ["Hawkeye", 1964], ["Scarlet Witch", 1964],
  ["Kang", 1964], ["Daredevil", 1964], ["Green Goblin", 1964], ["Black Panther", 1966], ["Silver Surfer", 1966], ["Kingpin", 1967],
  ["Vision", 1968], ["Ultron", 1968], ["Falcon", 1969], ["Ghost Rider (Johnny Blaze)", 1972], ["Thanos", 1973], ["Blade", 1973],
  ["Shang-Chi", 1973], ["Wolverine", 1974], ["Punisher", 1974], ["Gamora", 1975], ["Moon Knight", 1975], ["Star-Lord", 1976],
  ["Rocket Raccoon", 1976], ["She-Hulk", 1980], ["Taskmaster", 1980], ["Beyonder", 1984], ["Venom", 1988], ["Deadpool", 1991],
  ["Thunderbolts", 1997], ["Yelena Belova", 1999], ["Sentry", 2000], ["Kate Bishop", 2005], ["Red Hulk", 2008],
  ["Miles Morales", 2011], ["America Chavez", 2011], ["Kamala Khan", 2013],
];

// Hand-written rounds: [question TR, question EN, right side [TR, EN], other side [TR, EN]].
export const VERSUS = [
  ["Infinity War'da hangisi daha önce ölür?", "Who dies first in Infinity War?", ["Loki", "Loki"], ["Gamora", "Gamora"]],
  ["Hangi Sonsuzluk Taşı MCU'da ekrana daha önce çıkar?", "Which Infinity Stone appears on screen first in the MCU?", ["Uzay Taşı (Tesseract)", "Space Stone (Tesseract)"], ["Zihin Taşı (asa)", "Mind Stone (sceptre)"]],
  ["MCU'da hangisi daha önce doğdu?", "Who was born first in the MCU?", ["Bucky Barnes (1917)", "Bucky Barnes (1917)"], ["Steve Rogers (1918)", "Steve Rogers (1918)"]],
  ["Wanda ekrana ilk kez nerede çıkar?", "Where does Wanda first appear on screen?", ["The Winter Soldier'ın jenerik sahnesi", "The Winter Soldier's credits scene"], ["Age of Ultron'un açılışı", "Age of Ultron's opening"]],
  ["Thanos'un yüzünü ilk kez hangi filmde görürüz?", "In which film do we first see Thanos's face?", ["The Avengers (2012)", "The Avengers (2012)"], ["Guardians of the Galaxy", "Guardians of the Galaxy"]],
  ["Infinity War'da Thanos'un eline en son hangi taş geçer?", "Which stone does Thanos get last in Infinity War?", ["Zihin Taşı", "Mind Stone"], ["Zaman Taşı", "Time Stone"]],
  ["Thor, Korg'la ilk kez hangi filmde tanışır?", "In which film does Thor first meet Korg?", ["Thor: Ragnarok", "Thor: Ragnarok"], ["Thor: Love and Thunder", "Thor: Love and Thunder"]],
  ["Earth-838'in Illuminati'sinde hangisi vardı?", "Who was a member of Earth-838's Illuminati?", ["Charles Xavier", "Charles Xavier"], ["Magneto", "Magneto"]],
  ["TVA'yı gerçekte kim kurdu?", "Who really founded the TVA?", ["He Who Remains", "He Who Remains"], ["Ravonna Renslayer", "Ravonna Renslayer"]],
  ["Hangi film daha uzun?", "Which film is longer?", ["Avengers: Endgame", "Avengers: Endgame"], ["Avengers: Infinity War", "Avengers: Infinity War"]],
  ["Dünya genelinde hangisi daha çok hasılat yaptı?", "Which earned more worldwide?", ["Avengers: Infinity War", "Avengers: Infinity War"], ["Spider-Man: No Way Home", "Spider-Man: No Way Home"]],
  ["Dünya genelinde hangisi daha çok hasılat yaptı?", "Which earned more worldwide?", ["The Avengers (2012)", "The Avengers (2012)"], ["Black Panther", "Black Panther"]],
  ["Dünya genelinde hangisi daha çok hasılat yaptı?", "Which earned more worldwide?", ["Deadpool & Wolverine", "Deadpool & Wolverine"], ["Captain Marvel", "Captain Marvel"]],
  ["Thanos'un Sonsuzluk Eldiveni nerede yapıldı?", "Where was Thanos's Infinity Gauntlet made?", ["Nidavellir", "Nidavellir"], ["Titan", "Titan"]],
  ["Star-Lord'un biyolojik babası hangisi?", "Who is Star-Lord's biological father?", ["Ego", "Ego"], ["Yondu", "Yondu"]],
  ["Vision'ın ilk savaşı nerede geçti?", "Where was Vision's first battle?", ["Sokovya", "Sokovia"], ["Lagos", "Lagos"]],
  ["Hangisi daha önce yayınlandı?", "Which came out first?", ["WandaVision", "WandaVision"], ["Loki", "Loki"]],
  ["Hangisi daha önce yayınlandı?", "Which came out first?", ["The Falcon and the Winter Soldier", "The Falcon and the Winter Soldier"], ["Hawkeye", "Hawkeye"]],
];
