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
  const [coucher, setCoucher] = useState('')
  const [reveil, setReveil] = useState('')
  const [qualite, setQualite] = useState('')
  const [commentaire, setCommentaire] = useState('')
  const [idModifie, setIdModifie] = useState<number | null>(null)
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

  function viderFormulaire() {
    setIdModifie(null)
    setCoucher('')
    setReveil('')
    setQualite('')
    setCommentaire('')
    setMessage('')
  }

  function modifier(nuit: Nuit) {
    setIdModifie(nuit.id)
    setCoucher(nuit.bedtime.replace(' ', 'T'))
    setReveil(nuit.wakeup_time.replace(' ', 'T'))
    setQualite(String(nuit.quality ?? ''))
    setCommentaire(nuit.notes ?? '')
    setMessage('')
    document.getElementById('coucher')?.focus()
  }

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEnCours(true)
    setMessage('')
    try {
      // Le même formulaire sert à ajouter une nuit ou à modifier celle choisie.
      let url = '/sleep-logs'
      let methode = 'POST'
      if (idModifie !== null) {
        url += '/' + idModifie
        methode = 'PUT'
      }
      const reponse = await fetch(url, {
        method: methode,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bedtime: coucher, wakeup_time: reveil, quality: Number(qualite), notes: commentaire,
        }),
      })
      if (!reponse.ok) {
        const erreur = await reponse.json()
        setMessage(erreur.message)
        return
      }
      viderFormulaire()
      setMessage(idModifie === null ? 'Nuit ajoutée.' : 'Nuit modifiée.')
      await chargerNuits()
    } catch {
      setMessage('Impossible de joindre le serveur. Vérifie que l’API est démarrée.')
    } finally {
      setEnCours(false)
    }
  }

  async function supprimer(id: number) {
    if (!window.confirm('Supprimer cette nuit du journal ?')) return
    setEnCours(true)
    try {
      const reponse = await fetch('/sleep-logs/' + id, { method: 'DELETE' })
      if (!reponse.ok) {
        const erreur = await reponse.json()
        setMessage(erreur.message)
        return
      }
      if (idModifie === id) viderFormulaire()
      setMessage('Nuit supprimée.')
      await chargerNuits()
    } catch {
      setMessage('Impossible de joindre le serveur.')
    } finally {
      setEnCours(false)
    }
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
      <h1>Mon journal de sommeil</h1>
      <form onSubmit={enregistrer}>
        <fieldset disabled={enCours}>
          <legend>{idModifie === null ? 'Ajouter une nuit' : 'Modifier la nuit'}</legend>
          <p>Dates et heures de Paris.</p>

          <label htmlFor="coucher">Coucher</label>
          <input id="coucher" type="datetime-local" step="1" required
            value={coucher} onChange={event => setCoucher(event.target.value)} />

          <label htmlFor="reveil">Réveil</label>
          <input id="reveil" type="datetime-local" step="1" required
            value={reveil} onChange={event => setReveil(event.target.value)} />

          <label htmlFor="qualite">Qualité du sommeil (de 1 à 10)</label>
          <input id="qualite" type="number" min="1" max="10" required
            value={qualite} onChange={event => setQualite(event.target.value)} />

          <label htmlFor="commentaire">Commentaire (facultatif)</label>
          <textarea id="commentaire" rows={3}
            value={commentaire} onChange={event => setCommentaire(event.target.value)} />

          <p>
            <button type="submit">{idModifie === null ? 'Ajouter la nuit' : 'Enregistrer les modifications'}</button>
            {idModifie !== null && <button type="button" onClick={viderFormulaire}>Annuler</button>}
          </p>
        </fieldset>
      </form>
      <p role="status">{message}</p>

      <h2 id="historique">Historique des nuits</h2>
      <p>Nuits enregistrées : {etatHistorique === 'prêt' ? nuits.length : '—'}</p>
      <p>Durée moyenne : {moyenne}</p>
      {etatHistorique === 'chargement' && <p>Chargement des nuits…</p>}
      {etatHistorique === 'erreur' && (
        <p role="alert">Historique indisponible. <button onClick={chargerNuits} disabled={enCours}>Réessayer</button></p>
      )}
      {etatHistorique === 'prêt' && nuits.length === 0 && <p>Aucune nuit enregistrée.</p>}

      {nuits.length > 0 && (
        <div className="historique">
          <table aria-labelledby="historique">
            <thead>
              <tr>
                <th>Coucher</th>
                <th>Réveil</th>
                <th>Durée</th>
                <th>Qualité</th>
                <th>Commentaire</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {nuits.map(nuit => (
                <tr key={nuit.id}>
                  <td>{afficherDateHeure(nuit.bedtime)}</td>
                  <td>{afficherDateHeure(nuit.wakeup_time)}</td>
                  <td>{afficherDuree(nuit.duree_minutes)}</td>
                  <td>{nuit.quality === null ? 'Non renseignée' : nuit.quality + '/10'}</td>
                  <td>{nuit.notes}</td>
                  <td>
                    <button disabled={enCours} onClick={() => modifier(nuit)}>Modifier</button>{' '}
                    <button disabled={enCours} onClick={() => supprimer(nuit.id)}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default App
