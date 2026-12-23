import assert from 'node:assert/strict'
import {initializeApp,deleteApp} from 'firebase/app'
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,signOut,signInWithEmailAndPassword,onAuthStateChanged} from 'firebase/auth'
const app=initializeApp({projectId:'demo-kate',apiKey:'demo-test-only'})
const auth=getAuth(app)
connectAuthEmulator(auth,'http://127.0.0.1:9299',{disableWarnings:true})
const email=crypto.randomUUID()+'@example.test'
const password=crypto.randomUUID()
const states=[]
const stop=onAuthStateChanged(auth,u=>states.push(u?.uid||null))
try{
 const {user}=await createUserWithEmailAndPassword(auth,email,password)
 assert.equal(user.emailVerified,false)
 await signOut(auth)
 assert.equal(auth.currentUser,null)
 await assert.rejects(signInWithEmailAndPassword(auth,email,crypto.randomUUID()),e=>['auth/wrong-password','auth/invalid-credential','auth/invalid-login-credentials'].includes(e.code))
 assert.equal(auth.currentUser,null)
 await signInWithEmailAndPassword(auth,email,password)
 assert.equal(auth.currentUser.uid,user.uid)
 await signOut(auth)
 assert.deepEqual(states.slice(-4),[user.uid,null,user.uid,null])
 console.log('Local sign-up, rejected credentials, sign-in and sign-out passed')
}finally{stop();await deleteApp(app)}
