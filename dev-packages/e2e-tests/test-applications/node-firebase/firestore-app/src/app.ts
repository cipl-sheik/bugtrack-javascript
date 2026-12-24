import * as BugTrack from '@bugtrack/node';
import './init';
import express from 'express';
import type { FirebaseOptions } from '@firebase/app';
import { initializeApp } from 'firebase/app';
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  setDoc,
} from 'firebase/firestore/lite';

const options: FirebaseOptions = {
  projectId: 'bugtrack-15d85',
  apiKey: 'bugtrack-fake-api-key',
};

const app = initializeApp(options);

const db = getFirestore(app);
connectFirestoreEmulator(db, '127.0.0.1', 8080);
const citiesRef = collection(db, 'cities');

async function addCity(): Promise<void> {
  await addDoc(citiesRef, {
    name: 'San Francisco',
  });
}

async function getCities(): Promise<unknown> {
  const citySnapshot = await getDocs(citiesRef);
  const cityList = citySnapshot.docs.map(doc => doc.data());
  return cityList;
}

async function deleteCity(): Promise<void> {
  await deleteDoc(doc(citiesRef, 'SF'));
}

async function setCity(): Promise<void> {
  await setDoc(doc(citiesRef, 'SF'), {
    name: 'San Francisco',
    state: 'CA',
    country: 'USA',
    capital: false,
    population: 860000,
    regions: ['west_coast', 'norcal'],
  });
}

const expressApp = express();
const port = 3030;

expressApp.get('/test', async function (req, res) {
  await BugTrack.startSpan({ name: 'Test Transaction' }, async () => {
    await addCity();
    await setCity();
    await getCities();
    await deleteCity();
  });
  await BugTrack.flush();
  res.send({ version: 'v1' });
});

expressApp.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
