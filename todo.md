[DONE] 
 -----------------custom scrollbar css

 -----------fix revenue caluclation bugs on the hosts tab in superdamin dashboard

 -----------add fonts upload for the themes 

 ------------fetch in the substriptions form and tab the prices after stripe price id is added

 ------------check i18n translations everywhere

 ------------integrate statistics in the dashoboards for hosts and superdamin

 --------------host gameplay page, fix alignemnts 

 -------------fix password allowed characters 

 -------------create standard componets with props and children to uniform the ui (buttons, inputs, cards, etc)

----------------implement basic - premium - ultimate features in the quiz creation form 

-----------------cron or webhooks or superadmin manage "deead db data" (quiz, questions, answers, images, etc)

------------------verify unassigned plans fallbacks

------------------secure stripe api keys

------------------fix cureency rounding bug (korean woung as an example)

------------------implement unsubscribe and customer portal 

------------------verify currencies bugs (100% done)

------------------try card not accepted error

------------------implement demo quizes 

------------------api + caching 

------------------implement admin qr code game control

------------------refactoring fe ui for host and players

 
[TODO]


-->webhook stripe renews

-implement teams feature 

-implement quiz preview before publishing

-verfify that when host lauches quiz lastsession, quizplayed and total players infos are updated

-add info when quiz amount is reached (you can delete and create a new one to continue)

-check all the chekout logic


[NEW]

-Refactoring del Data Access Layer: Introduci il generic-service.ts con unstable_cache per eliminare le chiamate /api interne. Questo renderà l'app istantanea.

-Caching Strategico: Userai i profili HOST (24h) e PUBLIC (1 settimana) per alleggerire il carico, lasciando all'Admin la velocità del tempo reale.

-Big Data in Background: Implementerai il salvataggio dei JSON su Cloudflare R2 tramite waitUntil. L'utente vede la classifica e tu, nel frattempo, stai costruendo il tuo "tesoro" di analytics senza che nessuno se ne accorga.

-zod come validation 

-playwright for e2e tests

[Cancelled]

-consider superadmin stripe pk and sk credentials save/edit in admin dashboard and other superadmin settings