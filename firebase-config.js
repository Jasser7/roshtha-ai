/* Firebase wiring for Roshtha AI — project jasser-medical-apps (Spark, free).
   Anonymous sign-in gives each browser a stable uid; every scan is stored under
   users/{uid}/scans. Security rules only allow a user to read/write their own docs. */
(function () {
  var config = {
    apiKey: "AIzaSyAslgpaewb8jjWvo6JgQPTX_eSL39nazqE",
    authDomain: "jasser-medical-apps.firebaseapp.com",
    projectId: "jasser-medical-apps",
    storageBucket: "jasser-medical-apps.firebasestorage.app",
    messagingSenderId: "943791797578",
    appId: "1:943791797578:web:f8f97667386ffe9d5d7db3"
  };
  var APP = "Roshtha AI";
  if (!window.firebase || !firebase.initializeApp) {
    console.warn('Firebase SDK not loaded');
    return;
  }
  try { firebase.initializeApp(config); } catch (e) { /* already initialized */ }
  var auth = firebase.auth();
  var db = firebase.firestore();
  var ready = auth.signInAnonymously().then(function (cred) {
    return cred && cred.user ? cred.user.uid : (auth.currentUser && auth.currentUser.uid);
  }).catch(function (e) {
    console.warn('Firebase sign-in failed: ' + ((e && e.code) || e));
    return null;
  });

  function uidNow() { return (auth.currentUser && auth.currentUser.uid) || null; }

  window.FB = {
    ready: ready,
    saveRecord: function (collection, json) {
      return ready.then(function (uid) {
        uid = uid || uidNow();
        if (!uid) return null;
        var data;
        try { data = JSON.parse(json); } catch (e) { return null; }
        data.savedAt = firebase.firestore.FieldValue.serverTimestamp();
        return db.collection('users').doc(uid).collection(collection || 'records').add(data);
      }).catch(function (e) {
        console.warn('Firebase record save failed: ' + ((e && e.code) || e));
        return null;
      });
    },
    uid: uidNow,
    saveScan: function (payload) {
      return ready.then(function (uid) {
        uid = uid || uidNow();
        if (!uid) return null;
        payload = payload || {};
        var probs = payload.probs || null;
        var top = 0;
        if (probs && probs.length) {
          for (var i = 1; i < probs.length; i++) { if (probs[i] > probs[top]) top = i; }
        }
        return db.collection('users').doc(uid).collection('scans').add({
          app: APP,
          probs: probs,
          topIndex: top,
          topConfidence: probs ? Math.round(probs[top] * 1000) / 1000 : null,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          ua: navigator.userAgent.slice(0, 120)
        });
      }).catch(function (e) {
        console.warn('Firebase save failed: ' + ((e && e.code) || e));
        return null;
      });
    }
  };
})();
