import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

type Nuit = {
  id: number
  bedtime: string
  wakeup_time: string
  quality: number | null
  notes: string | null
  duree_minutes: number
}

function afficherDuree(minutes: number) {
  const heures = Math.floor(minutes / 60)
  return heures + ' h ' + String(minutes % 60).padStart(2, '0')
}

function afficherDateHeure(valeur: string) {
  const [annee, mois, jour] = valeur.slice(0, 10).split('-')
  return jour + '/' + mois + '/' + annee + ' à ' + valeur.slice(11, 16)
}

function App() {
  const [nuits, setNuits] = useState<Nuit[]>([])
  const [edition, setEdition] = useState<Nuit | null>(null)
  const [etatHistorique, setEtatHistorique] = useState('chargement')
  const [enCours, setEnCours] = useState(false)
  const [message, setMessage] = useState('')

  function chargerNuits() {
    return fetch('/sleep-logs')
      .then(reponse => {
        if (!reponse.ok) throw new Error()
        return reponse.json()
      })
      .then(liste => {
        setNuits(liste)
        setEtatHistorique('prêt')
      })
      .catch(() => setEtatHistorique('erreur'))
  }

  useEffect(() => {
    chargerNuits()
  }, [])

  function choisirNuit(nuit: Nuit | null) {
    document.querySelector('form')?.reset()
    setEdition(nuit)
    setMessage('')
  }

  async function envoyer(url: string, options: RequestInit, confirmation: string) {
    setEnCours(true)
    setMessage('')
    try {
      const reponse = await fetch(url, options)
      if (!reponse.ok) {
        const erreur = await reponse.json()
        setMessage(erreur.message)
        return false
      }
      setMessage(confirmation)
      await chargerNuits()
      return true
    } catch {
      setMessage('Impossible de joindre le serveur.')
      return false
    } finally {
      setEnCours(false)
    }
  }

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formulaire = event.currentTarget
    const champs = new FormData(formulaire)
    const nuit = {
      bedtime: champs.get('coucher'),
      wakeup_time: champs.get('reveil'),
      quality: Number(champs.get('qualite')),
      notes: champs.get('commentaire'),
    }
    const url = edition ? '/sleep-logs/' + edition.id : '/sleep-logs'
    const ok = await envoyer(url, {
      method: edition ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuit),
    }, edition ? 'Nuit modifiée.' : 'Nuit ajoutée.')
    if (ok) {
      formulaire.reset()
      setEdition(null)
    }
  }

  async function supprimer(id: number) {
    if (!window.confirm('Supprimer cette nuit du journal ?')) return
    const ok = await envoyer('/sleep-logs/' + id, { method: 'DELETE' }, 'Nuit supprimée.')
    if (ok && edition?.id === id) setEdition(null)
  }

  let totalMinutes = 0
  for (const nuit of nuits) {
    totalMinutes += nuit.duree_minutes
  }
  let moyenne = '—'
  if (etatHistorique === 'prêt' && nuits.length > 0) {
    moyenne = afficherDuree(Math.round(totalMinutes / nuits.length))
  }

  return (
    <main>
      <h1>Suivi du sommeil</h1>
      <p>Dates et heures de Paris.</p>
      {/* Changer de nuit recrée le formulaire avec les valeurs de cette nuit. */}
      <form key={edition?.id ?? 'ajout'} onSubmit={enregistrer}>
        <p>
          <label htmlFor="coucher">Coucher</label><br />
          <input id="coucher" name="coucher" type="datetime-local" step="1" required disabled={enCours}
            autoFocus={edition !== null} defaultValue={edition?.bedtime.replace(' ', 'T')} />
        </p>
        <p>
          <label htmlFor="reveil">Réveil</label><br />
          <input id="reveil" name="reveil" type="datetime-local" step="1" required disabled={enCours}
            defaultValue={edition?.wakeup_time.replace(' ', 'T')} />
        </p>
        <p>
          <label htmlFor="qualite">Qualité du sommeil (de 1 à 10)</label><br />
          <input id="qualite" name="qualite" type="number" min="1" max="10" required disabled={enCours}
            defaultValue={edition?.quality ?? ''} />
        </p>
        <p>
          <label htmlFor="commentaire">Commentaire (facultatif)</label><br />
          <textarea id="commentaire" name="commentaire" rows={3} disabled={enCours}
            defaultValue={edition?.notes ?? ''} />
        </p>
        <button type="submit" disabled={enCours}>{edition ? 'Enregistrer' : 'Ajouter'}</button>{' '}
        {edition && <button type="button" disabled={enCours} onClick={() => choisirNuit(null)}>Annuler</button>}
      </form>
      <p role="status">{message}</p>

      <h2>Historique des nuits</h2>
      <p>Nuits enregistrées : {etatHistorique === 'prêt' ? nuits.length : '—'}</p>
      <p>Durée moyenne : {moyenne}</p>
      {etatHistorique === 'chargement' && <p>Chargement des nuits…</p>}
      {etatHistorique === 'erreur' && (
        <p role="alert">Historique indisponible. <button onClick={chargerNuits} disabled={enCours}>Réessayer</button></p>
      )}
      {etatHistorique === 'prêt' && nuits.length === 0 && <p>Aucune nuit enregistrée.</p>}

      <ul>
        {nuits.map(nuit => (
          <li key={nuit.id}>
            Coucher : {afficherDateHeure(nuit.bedtime)}<br />
            Réveil : {afficherDateHeure(nuit.wakeup_time)}<br />
            Durée : {afficherDuree(nuit.duree_minutes)}<br />
            Qualité : {nuit.quality === null ? 'Non renseignée' : nuit.quality + '/10'}
            {nuit.notes && <p>Commentaire : {nuit.notes}</p>}
            <div>
              <button disabled={enCours} onClick={() => choisirNuit(nuit)}>Modifier</button>{' '}
              <button disabled={enCours} onClick={() => supprimer(nuit.id)}>Supprimer</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}

export default App
