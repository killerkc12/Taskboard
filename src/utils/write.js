// Firestore writes show up straight away from the offline cache; the server confirms later.
// So the UI doesn't wait for them. If one is refused (rules, signed out), say so.
export const inBackground = (promise) =>
    promise.catch((err) => {
        console.error(err);
        window.alert("Couldn't save that change. Check your connection and try again.");
    });
