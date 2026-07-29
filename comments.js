// ============================================================
// Live "wishes wall" — shared comments powered by Firebase Firestore.
//
// Config below is already filled in with your real project
// (sara-widding). Remaining one-time setup in the Firebase console
// (only if you haven't done this yet):
//
// 1. https://console.firebase.google.com -> open the "sara-widding" project.
// 2. Left sidebar: Build > Firestore Database > Create database
//    (choose a region close to your guests; you can start in
//    "production mode" since we set our own rules below).
// 3. In Firestore's "Rules" tab, paste the rules from the comment
//    block at the bottom of this file, then click "Publish".
// 4. Make sure this file (with the config below) sits next to
//    index.html on the real server — not just locally.
// ============================================================

(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyBSzRGElnVpgCmKCLgy6jedv1TIoaS3LVQ",
    authDomain: "sara-widding.firebaseapp.com",
    projectId: "sara-widding",
    storageBucket: "sara-widding.firebasestorage.app",
    messagingSenderId: "593694700610",
    appId: "1:593694700610:web:8865713d99f7be75e9e9db",
  };

  const form = document.getElementById("comment-form");
  const nameInput = document.getElementById("comment-name");
  const msgInput = document.getElementById("comment-message");
  const list = document.getElementById("comments-list");

  if (!form || !list) return;

  if (typeof firebase === "undefined") {
    console.error("[comments] Firebase SDK not loaded (check the <script> tags in index.html).");
    list.innerHTML = '<p class="comments-empty">تعذر تحميل التهاني حاليًا</p>';
    return;
  }

  firebase.initializeApp(firebaseConfig);
  const db = firebase.firestore();
  const commentsRef = db.collection("comments");

  function renderComments(snapshot) {
    if (snapshot.empty) {
      list.innerHTML = '<p class="comments-empty">كن أول من يكتب تهنئة 🌸</p>';
      return;
    }
    list.innerHTML = "";
    snapshot.forEach((doc) => {
      const data = doc.data();
      const safeName = (data.name || "ضيف").toString().slice(0, 40);
      const safeMsg = (data.message || "").toString().slice(0, 300);

      const item = document.createElement("div");
      item.className = "comment-item";

      const nameEl = document.createElement("p");
      nameEl.className = "comment-name";
      nameEl.textContent = safeName;

      const msgEl = document.createElement("p");
      msgEl.className = "comment-message";
      msgEl.textContent = safeMsg;

      item.appendChild(nameEl);
      item.appendChild(msgEl);
      list.appendChild(item);
    });
  }

  commentsRef
    .orderBy("createdAt", "desc")
    .limit(50)
    .onSnapshot(renderComments, (err) => {
      console.error("[comments] failed to load — did you create the Firestore database and publish the rules? (see comments at the top of this file):", err);
      list.innerHTML = '<p class="comments-empty">تعذر تحميل التهاني حاليًا</p>';
    });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const message = msgInput.value.trim();
    if (!name || !message) return;

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    commentsRef
      .add({
        name: name.slice(0, 40),
        message: message.slice(0, 300),
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      })
      .then(() => {
        form.reset();
      })
      .catch((err) => {
        console.error("[comments] submit failed:", err);
        alert("حصل خطأ أثناء الإرسال، حاول تاني");
      })
      .finally(() => {
        submitBtn.disabled = false;
      });
  });
})();

// ============================================================
// Firestore security rules (paste these in the Firebase console,
// under Firestore Database > Rules, then click Publish):
//
// rules_version = '2';
// service cloud.firestore {
//   match /databases/{database}/documents {
//     match /comments/{commentId} {
//       allow read: if true;
//       allow create: if request.resource.data.name is string
//                     && request.resource.data.name.size() > 0
//                     && request.resource.data.name.size() <= 40
//                     && request.resource.data.message is string
//                     && request.resource.data.message.size() > 0
//                     && request.resource.data.message.size() <= 300;
//       allow update, delete: if false;
//     }
//   }
// }
// ============================================================