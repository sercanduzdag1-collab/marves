// Content for the two new games. Text only, written for this fan project; no images.
//
// MYSTERY: each puzzle has four clues, vaguest first, and four answers; the first answer is the right one.
// BATTLE: two sides; the first side is the right one (the server shuffles which side shows first).
// Most Battle rounds are built from dates: release years of the films (US release) and the year each character
// first appeared in print. Pairs are only made when the years differ by at least three, so no round hangs on a month.

export const MYSTERY = [
  { k: "char", c: [
    ["Bir HYDRA deneyine gönüllü oldu.", "She volunteered for a HYDRA experiment."],
    ["Bir taşın gücüyle uyandı; ikiz bir kardeşi vardı.", "A stone's power woke her gift; she had a twin brother."],
    ["Bir kasabayı on yıllar boyu süren bir diziye çevirdi.", "She turned a town into a sitcom that ran through the decades."],
    ["Westview'ı kendi gerçekliğiyle yeniden yazdı.", "She rewrote Westview with a reality of her own."]],
    o: [["Wanda Maximoff", "Wanda Maximoff"], ["Agatha Harkness", "Agatha Harkness"], ["Yelena Belova", "Yelena Belova"], ["Sharon Carter", "Sharon Carter"]] },
  { k: "char", c: [
    ["Doğduğu gün, başkasının kaldıramadığı bir şeyi kaldırdı.", "On the day he was born, he lifted what others could not."],
    ["Bedeni vibranyum ve sentetik dokudan yapıldı.", "His body was built of vibranium and synthetic tissue."],
    ["Alnında bir Sonsuzluk Taşı taşıdı.", "He carried an Infinity Stone in his forehead."],
    ["Tony'nin yapay zekâsı J.A.R.V.I.S. onun bir parçası oldu.", "Tony's AI, J.A.R.V.I.S., became part of him."]],
    o: [["Vision", "Vision"], ["Ultron", "Ultron"], ["Adam Warlock", "Adam Warlock"], ["Ego", "Ego"]] },
  { k: "char", c: [
    ["Bir zaman ihlali yüzünden tutuklandı.", "He was arrested for a crime against time."],
    ["Bir analistle, jet-ski sohbetleriyle dost oldu.", "He became friends with an analyst who talked about jet skis."],
    ["Sonunda zaman dallarını tutan bir tahtta oturdu.", "In the end he sat on a throne holding the branches of time."],
    ["Yalanların Tanrısı olarak bilinir.", "He is known as the God of Mischief."]],
    o: [["Loki", "Loki"], ["Sylvie", "Sylvie"], ["Mobius", "Mobius"], ["He Who Remains", "He Who Remains"]] },
  { k: "char", c: [
    ["MCU'da 1917'de doğdu.", "In the MCU he was born in 1917."],
    ["Bir trenden düşüp öldüğü sanıldı.", "He was thought to have died falling from a train."],
    ["On kelimelik bir dizi onu bir silaha çevirirdi.", "A string of ten words turned him into a weapon."],
    ["Metal bir kolu var; adı Kış Askeri'ydi.", "He has a metal arm; they called him the Winter Soldier."]],
    o: [["Bucky Barnes", "Bucky Barnes"], ["Steve Rogers", "Steve Rogers"], ["Sam Wilson", "Sam Wilson"], ["John Walker", "John Walker"]] },
  { k: "char", c: [
    ["Kardeşiyle yaptığı her dövüşü kaybetti.", "She lost every fight with her sister."],
    ["Her yenilgide bedeninin bir parçası söküldü ve makineyle değiştirildi.", "After each defeat a part of her body was replaced with machinery."],
    ["Bir zaman yolculuğunda geçmişteki kendisiyle karşılaştı.", "On a time-travel mission she met her past self."],
    ["Thanos'un evlatlık kızlarından biri.", "She is one of Thanos's adopted daughters."]],
    o: [["Nebula", "Nebula"], ["Gamora", "Gamora"], ["Mantis", "Mantis"], ["Proxima Midnight", "Proxima Midnight"]] },
  { k: "char", c: [
    ["Ravager'ların arasından sürüldü.", "He was cast out by the other Ravagers."],
    ["Bir çocuğu teslim etmesi gerekirken onu yanında büyüttü.", "Paid to deliver a boy, he raised him instead."],
    ["Uzayda öldü; cenazesine Ravager gemileri geldi.", "He died in space, and Ravager ships came to his funeral."],
    ["Islıkla yönettiği bir oku vardı.", "He had an arrow he steered by whistling."]],
    o: [["Yondu", "Yondu"], ["Kraglin", "Kraglin"], ["Stakar Ogord", "Stakar Ogord"], ["Taserface", "Taserface"]] },
  { k: "char", c: [
    ["Bir gözünü bir 'kedi' yüzünden kaybetti.", "He lost an eye to a 'cat'."],
    ["Bir ekibe, bir pilotun çağrı adından esinlenerek ad verdi.", "He named a team after a pilot's call sign."],
    ["Ölümünü sahneledi; mezar taşına Hezekiel 25:17 yazıldı.", "He faked his death; his headstone reads Ezekiel 25:17."],
    ["S.H.I.E.L.D.'in direktörüydü.", "He was the director of S.H.I.E.L.D."]],
    o: [["Nick Fury", "Nick Fury"], ["Phil Coulson", "Phil Coulson"], ["Maria Hill", "Maria Hill"], ["Alexander Pierce", "Alexander Pierce"]] },
  { k: "char", c: [
    ["Bir takım eski koleksiyon kartını imzalatmak istiyordu.", "He hoped to get a set of vintage trading cards signed."],
    ["New Mexico'da bir kraterin başında nöbet tuttu.", "He stood guard over a crater in New Mexico."],
    ["Loki'nin asasıyla vuruldu.", "He was run through by Loki's sceptre."],
    ["Ölümü Avengers'ı bir araya getiren S.H.I.E.L.D. ajanı.", "The S.H.I.E.L.D. agent whose death brought the Avengers together."]],
    o: [["Phil Coulson", "Phil Coulson"], ["Jasper Sitwell", "Jasper Sitwell"], ["Brock Rumlow", "Brock Rumlow"], ["Everett Ross", "Everett Ross"]] },
  { k: "char", c: [
    ["Binlerce yıl boyunca gezegenlere tohum ekti.", "For thousands of years he planted seeds on other worlds."],
    ["Oğluna ışıktan bir topla oyun oynamayı öğretti.", "He taught his son to play catch with a ball of light."],
    ["Kendisini bir Celestial olarak tanıttı.", "He called himself a Celestial."],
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
    ["Kendi varyantlarıyla yapılan bir savaşı bitirdi.", "He ended a war between versions of himself."],
    ["Öldürüldüğünde zaman dalları yeniden çoğaldı.", "When he was killed, the branches of time spread again."],
    ["TVA'yı kuran asıl kişi oydu.", "He was the real founder of the TVA."]],
    o: [["He Who Remains", "He Who Remains"], ["Mobius", "Mobius"], ["Ravonna Renslayer", "Ravonna Renslayer"], ["Hunter B-15", "Hunter B-15"]] },
  { k: "char", c: [
    ["S.H.I.E.L.D.'in kurucularından biri.", "She was one of the founders of S.H.I.E.L.D."],
    ["Bir uçağın telsizinden gelen son sesi dinledi.", "She heard the last voice from a plane's radio."],
    ["Başka bir evrende kalkanı o taşıdı.", "In another universe, she was the one with the shield."],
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
    ["Hafızası silinip başka bir halkın savaşçısı yapıldı.", "Her memory was wiped and she was trained as another people's warrior."],
    ["Deneysel bir motorun patlamasıyla güç kazandı.", "She gained her powers when an experimental engine exploded."],
    ["Fury'nin çağrı cihazı ona ulaşmak içindi.", "Fury's pager was meant to reach her."],
    ["Kree'ler ona Vers adını verdi.", "The Kree called her Vers."]],
    o: [["Carol Danvers", "Carol Danvers"], ["Monica Rambeau", "Monica Rambeau"], ["Maria Rambeau", "Maria Rambeau"], ["Kamala Khan", "Kamala Khan"]] },
  { k: "char", c: [
    ["Annesi bir büyücüydü.", "His mother was a sorceress."],
    ["Üniversitede Reed Richards'ın rakibiydi.", "At university he was Reed Richards's rival."],
    ["Bir ülkeyi demir yumrukla yönetir.", "He rules a country with an iron fist."],
    ["Latveria'nın hükümdarı.", "The monarch of Latveria."]],
    o: [["Doctor Doom", "Doctor Doom"], ["Kang", "Kang"], ["Mephisto", "Mephisto"], ["Namor", "Namor"]] },
  { k: "char", c: [
    ["Çizgi romanlarda kendi cep evrenlerini yaratabilir.", "In the comics he can create pocket universes of his own."],
    ["Babası bir dâhi, annesi görünmez olabiliyor.", "His father is a genius; his mother can turn invisible."],
    ["Fantastic Four: First Steps'te dünyaya geldi.", "He is born in The Fantastic Four: First Steps."],
    ["Reed ve Sue'nun oğlu.", "Reed and Sue's son."]],
    o: [["Franklin Richards", "Franklin Richards"], ["Valeria Richards", "Valeria Richards"], ["Johnny Storm", "Johnny Storm"], ["Ben Grimm", "Ben Grimm"]] },
  { k: "char", c: [
    ["Jet-ski'lere hayrandır.", "He is in love with jet skis."],
    ["TVA'da analist olarak çalışır.", "He works as an analyst at the TVA."],
    ["Dünya'da unuttuğu bir hayatı olduğunu öğrendi.", "He learned he once had a life on Earth he had forgotten."],
    ["Bir Loki'nin en yakın dostu oldu.", "He became a Loki's closest friend."]],
    o: [["Mobius", "Mobius"], ["Hunter B-15", "Hunter B-15"], ["Casey", "Casey"], ["Ouroboros (O.B.)", "Ouroboros (O.B.)"]] },

  { k: "film", c: [
    ["Üç dev uçan gemiyi kapsayan bir proje var.", "A project built around three giant flying ships."],
    ["Kalabalık bir asansörde bir dövüş yaşanır.", "A fight breaks out in a crowded lift."],
    ["Güvenilen bir örgütün içinden başka bir örgüt çıkar.", "One organisation is found hiding inside another."],
    ["Kaptan'ın eski dostu karşısına düşman olarak çıkar.", "The Captain's old friend comes back as his enemy."]],
    o: [["Captain America: The Winter Soldier", "Captain America: The Winter Soldier"], ["Captain America: Civil War", "Captain America: Civil War"], ["Captain America: The First Avenger", "Captain America: The First Avenger"], ["Avengers: Age of Ultron", "Avengers: Age of Ultron"]] },
  { k: "film", c: [
    ["Bir kaçış planı birinin protez bacağına dayanıyor gibi görünür.", "An escape plan seems to need somebody's prosthetic leg."],
    ["Kahramanlar Xandar'ı kurtarır.", "The heroes save Xandar."],
    ["Bir dans yarışması kötünün dikkatini dağıtır.", "A dance-off distracts the villain."],
    ["'Awesome Mix Vol. 1' adlı bir kaset.", "A tape called 'Awesome Mix Vol. 1'."]],
    o: [["Guardians of the Galaxy", "Guardians of the Galaxy"], ["Guardians of the Galaxy Vol. 2", "Guardians of the Galaxy Vol. 2"], ["Thor: Ragnarok", "Thor: Ragnarok"], ["Captain Marvel", "Captain Marvel"]] },
  { k: "film", c: [
    ["Bir gladyatör arenası.", "A gladiator arena."],
    ["Bir kahraman, rakibine 'iş arkadaşı' der.", "A hero calls his opponent 'a friend from work'."],
    ["Bir gezegen, gökteki kapılardan düşen çöplerle dolu.", "A planet piled with junk that falls through holes in the sky."],
    ["Halk, yok olan yurdunu bir gemiyle terk eder.", "A people flee their destroyed home on a ship."]],
    o: [["Thor: Ragnarok", "Thor: Ragnarok"], ["Thor: The Dark World", "Thor: The Dark World"], ["Thor: Love and Thunder", "Thor: Love and Thunder"], ["Thor", "Thor"]] },
  { k: "film", c: [
    ["Film, bir gemiden gelen imdat çağrısıyla açılır.", "The film opens with a distress call from a ship."],
    ["Wakanda'da büyük bir savaş olur.", "A great battle is fought in Wakanda."],
    ["Kötü, filmin sonunda bir kulübeden gün doğumunu izler.", "At the end the villain watches the sun rise from a hut."],
    ["Bir parmak şıklatması.", "A snap of the fingers."]],
    o: [["Avengers: Infinity War", "Avengers: Infinity War"], ["Avengers: Endgame", "Avengers: Endgame"], ["Avengers: Age of Ultron", "Avengers: Age of Ultron"], ["Captain America: Civil War", "Captain America: Civil War"]] },
  { k: "film", c: [
    ["Bir feribot ikiye bölünür.", "A ferry is split in two."],
    ["Bir okul gezisinde bir anıtın asansöründe kurtarma yapılır.", "On a school trip, a lift in a monument has to be saved."],
    ["Kötü, kahramanın randevusunun babası çıkar.", "The villain turns out to be the father of the hero's date."],
    ["Tony Stark'ın verdiği kostümde bir yapay zekâ vardır.", "The suit Tony Stark gave him has an AI inside."]],
    o: [["Spider-Man: Homecoming", "Spider-Man: Homecoming"], ["Spider-Man: Far From Home", "Spider-Man: Far From Home"], ["Spider-Man: No Way Home", "Spider-Man: No Way Home"], ["Captain America: Civil War", "Captain America: Civil War"]] },
  { k: "film", c: [
    ["Bir otobüste dövüş geçer.", "A fight on a bus."],
    ["Bin yıllık bir örgüt.", "An organisation a thousand years old."],
    ["Ta Lo adlı gizli bir köy.", "A hidden village called Ta Lo."],
    ["Bir babanın on bileziği.", "A father's ten rings."]],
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
    ["Birbirini öldürmek için aynı kasaya gönderilen ajanlar.", "Agents sent into the same vault to kill each other."],
    ["Karanlık bir güç, insanları gölgeye çevirir.", "A dark power turns people into shadows."],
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
    ["117 ülke imzaladı.", "117 countries signed it."],
    ["Lagos'taki bir patlama tetikledi.", "An explosion in Lagos set it off."],
    ["Kahramanları iki tarafa böldü.", "It split the heroes into two sides."],
    ["Kahramanları BM denetimine bağladı.", "It put the heroes under United Nations control."]],
    o: [["Sokovya Anlaşmaları", "The Sokovia Accords"], ["Insight Projesi", "Project Insight"], ["Avengers Girişimi", "The Avengers Initiative"], ["Pegasus Projesi", "Project Pegasus"]] },
  { k: "event", c: [
    ["Bir binanın tepesinde bir geçit açıldı.", "A gateway opened on top of a building."],
    ["Uzaydan bir ordu aktı.", "An army poured in from space."],
    ["Bir nükleer füze geçitten geri yollandı.", "A nuclear missile was sent back through the gateway."],
    ["Avengers ilk kez birlikte savaştı.", "The Avengers fought together for the first time."]],
    o: [["New York Savaşı", "The Battle of New York"], ["Sokovya Savaşı", "The Battle of Sokovia"], ["Dünya Savaşı (Endgame)", "The Battle of Earth (Endgame)"], ["Wakanda Savaşı", "The Battle of Wakanda"]] },
  { k: "event", c: [
    ["Birkaç farklı yıla gidildi.", "They travelled to several different years."],
    ["Kuantum âleminden geçerek yapıldı.", "It was done through the quantum realm."],
    ["Bir ekip 1970'te bir askerî üsse gitti.", "One team went to an army base in 1970."],
    ["Amaç taşları Thanos'tan önce toplamaktı.", "The aim was to gather the stones before Thanos did."]],
    o: [["Zaman Soygunu", "The Time Heist"], ["Pegasus Projesi", "Project Pegasus"], ["Nexus olayı", "A Nexus event"], ["Yakınsama", "The Convergence"]] },
  { k: "event", c: [
    ["Bir büyücü tehlikeli bir kitabı kullandıktan sonra olur.", "It follows a sorcerer using a dangerous book."],
    ["Bir Strange varyantının evreni bunun yüzünden yok oldu.", "A variant Strange's universe was destroyed by it."],
    ["Clea, Strange'den bunu düzeltmesi için yardım ister.", "Clea asks Strange to help fix it."],
    ["İki evrenin çarpışıp birbirini yok etmesi.", "Two universes colliding and destroying each other."]],
    o: [["Yıkım (Incursion)", "An incursion"], ["Nexus olayı", "A Nexus event"], ["Yakınsama", "The Convergence"], ["Blip", "The Blip"]] },
  { k: "event", c: [
    ["Beş bin yılda bir yaşanır.", "It happens once every five thousand years."],
    ["Dokuz Diyar hizaya girer.", "The Nine Realms line up."],
    ["Kara Elfler bunu bekledi.", "The Dark Elves waited for it."],
    ["Son savaş Greenwich'te geçti.", "The final fight took place in Greenwich."]],
    o: [["Yakınsama", "The Convergence"], ["Ragnarok", "Ragnarok"], ["Yıkım (Incursion)", "An incursion"], ["Şıklatma", "The Snap"]] },
  { k: "event", c: [
    ["Hiç olmaması gereken bir an zamanı dallandırır.", "A moment that was never meant to happen branches time."],
    ["TVA bu dalları budar.", "The TVA prunes these branches."],
    ["Bir Loki'nin kaçışı da böyle sayıldı.", "One Loki's escape counted as one."],
    ["Kutsal Zaman Çizgisi'nden sapma.", "A deviation from the Sacred Timeline."]],
    o: [["Nexus olayı", "A Nexus event"], ["Yıkım (Incursion)", "An incursion"], ["Blip", "The Blip"], ["Yakınsama", "The Convergence"]] },
  { k: "event", c: [
    ["S.W.O.R.D. altıgen bir bariyeri inceledi.", "S.W.O.R.D. studied a hexagonal barrier."],
    ["İçerideki herkes bir rol oynuyordu.", "Everyone inside was playing a part."],
    ["Her bölüm farklı bir on yılın dizilerine benziyordu.", "Each episode looked like a sitcom from a different decade."],
    ["New Jersey'de bir kasaba.", "A town in New Jersey."]],
    o: [["Westview", "Westview"], ["Sokovya", "Sokovia"], ["Puente Antiguo", "Puente Antiguo"], ["Kamar-Taj", "Kamar-Taj"]] },

  { k: "place", c: [
    ["Evrende kaybolan şeyler buraya düşer.", "Things lost in the universe end up here."],
    ["Bir Büyük Usta yönetir.", "A Grandmaster rules it."],
    ["Hulk burada iki yıl şampiyon oldu.", "Hulk was champion here for two years."],
    ["Thor gladyatör olarak satıldı.", "Thor was sold as a gladiator here."]],
    o: [["Sakaar", "Sakaar"], ["Knowhere", "Knowhere"], ["Xandar", "Xandar"], ["Contraxia", "Contraxia"]] },
  { k: "place", c: [
    ["Bir madencilik kolonisi.", "A mining colony."],
    ["Koleksiyoncu'nun müzesi buradaydı.", "The Collector's museum was here."],
    ["Guardians bir süre burayı yurt edindi.", "The Guardians made it their home for a while."],
    ["Dev bir varlığın kesik başı.", "The severed head of a giant being."]],
    o: [["Knowhere", "Knowhere"], ["Sakaar", "Sakaar"], ["Morag", "Morag"], ["Vormir", "Vormir"]] },
  { k: "place", c: [
    ["Bir bekçi burada gelenleri bekler.", "A keeper waits here for whoever comes."],
    ["Verilen şeyin bir bedeli vardır.", "What you take here has a price."],
    ["Gamora burada öldü.", "Gamora died here."],
    ["Ruh Taşı'nın yeri.", "The home of the Soul Stone."]],
    o: [["Vormir", "Vormir"], ["Morag", "Morag"], ["Titan", "Titan"], ["Nidavellir", "Nidavellir"]] },
  { k: "place", c: [
    ["Bir yıldızın enerjisiyle çalışan bir dökümhane.", "A forge powered by a star."],
    ["Burada kalan son cüce Eitri'ydi.", "Eitri was the last dwarf left here."],
    ["Stormbreaker burada döküldü.", "Stormbreaker was forged here."],
    ["Thanos'un eldiveni de burada yapıldı.", "Thanos's gauntlet was made here too."]],
    o: [["Nidavellir", "Nidavellir"], ["Vanaheim", "Vanaheim"], ["Sakaar", "Sakaar"], ["Titan", "Titan"]] },
  { k: "place", c: [
    ["Denizin derinliklerinde saklı bir krallık.", "A kingdom hidden deep beneath the sea."],
    ["Halkı Mayaların torunlarıdır.", "Its people descend from the Maya."],
    ["Vibranyum burada da bulunur.", "Vibranium is found here too."],
    ["Namor'un krallığı.", "Namor's kingdom."]],
    o: [["Talokan", "Talokan"], ["Atlantis", "Atlantis"], ["Wakanda", "Wakanda"], ["Ta Lo", "Ta Lo"]] },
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
