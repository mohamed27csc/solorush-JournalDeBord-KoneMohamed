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

function afficherDate(valeur: string) {
  const [annee, mois, jour] = valeur.slice(0, 10).split('-')
  return jour + '/' + mois + '/' + annee
}

function App() {
  const [nuits, setNuits] = useState<Nuit[]>([])
  const [coucher, setCoucher] = useState('')
  const [reveil, setReveil] = useState('')
  const [qualite, setQualite] = useState('')
  const [commentaire, setCommentaire] = useState('')
  const [idModifie, setIdModifie] = useState<number | null>(null)
  const [chargement, setChargement] = useState(true)
  const [enCours, setEnCours] = useState(false)
  const [erreurHistorique, setErreurHistorique] = useState(false)
  const [message, setMessage] = useState('')

  function chargerNuits() {
    return fetch('/sleep-logs')
      .then(reponse => {
        if (!reponse.ok) throw new Error()
        return reponse.json()
      })
      .then(liste => {
        setNuits(liste)
        setErreurHistorique(false)
      })
      .catch(() => setErreurHistorique(true))
      .finally(() => setChargement(false))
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
  }

  function modifier(nuit: Nuit) {
    setIdModifie(nuit.id)
    setCoucher(nuit.bedtime.replace(' ', 'T'))
    setReveil(nuit.wakeup_time.replace(' ', 'T'))
    setQualite(nuit.quality?.toString() ?? '')
    setCommentaire(nuit.notes ?? '')
    setMessage('')
    document.getElementById('coucher')?.focus()
  }

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEnCours(true)
    setMessage('')
    try {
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
      setMessage(idModifie === null ? 'Nuit ajoutée.' : 'Nuit modifiée.')
      viderFormulaire()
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
  if (nuits.length > 0) moyenne = afficherDuree(Math.round(totalMinutes / nuits.length))

  return (
    <>
      <header><div className="largeur marque"><span aria-hidden="true">☾</span> SoloRush</div></header>
      <main className="largeur">
        <div className="introduction">
          <div>
            <h1>Mon journal de sommeil</h1>
            <p>Mes nuits, leur durée et mon ressenti au réveil.</p>
          </div>
          <dl className="resume">
            <div><dt>Nuits enregistrées</dt><dd>{chargement || erreurHistorique ? '—' : nuits.length}</dd></div>
            <div><dt>Durée moyenne</dt><dd>{chargement || erreurHistorique ? '—' : moyenne}</dd></div>
          </dl>
        </div>

        <p role="status" className="message">{message}</p>
        <div className="colonnes">
          <section className="panneau">
            <h2>{idModifie === null ? 'Ajouter une nuit' : 'Modifier la nuit'}</h2>
            <p className="indication">Dates et heures de Paris.</p>
            <form onSubmit={enregistrer}>
              <fieldset disabled={enCours}>
                <label htmlFor="coucher">Coucher</label>
                <input id="coucher" type="datetime-local" step="1" required value={coucher}
                  onChange={event => setCoucher(event.target.value)} />
                <label htmlFor="reveil">Réveil</label>
                <input id="reveil" type="datetime-local" step="1" required value={reveil}
                  onChange={event => setReveil(event.target.value)} />
                <label htmlFor="qualite">Qualité du sommeil <small>(de 1 à 10)</small></label>
                <input id="qualite" type="number" min="1" max="10" step="1" required
                  value={qualite} onChange={event => setQualite(event.target.value)} />
                <label htmlFor="commentaire">Commentaire <small>(facultatif)</small></label>
                <textarea id="commentaire" rows={3} value={commentaire}
                  onChange={event => setCommentaire(event.target.value)} />
                <div className="actions">
                  <button className="principal" type="submit">
                    {idModifie === null ? 'Ajouter la nuit' : 'Enregistrer les modifications'}
                  </button>
                  {idModifie !== null && <button type="button" onClick={viderFormulaire}>Annuler</button>}
                </div>
              </fieldset>
            </form>
          </section>

          <section className="historique" aria-label="Historique des nuits">
            <h2>Historique des nuits</h2>
            {chargement && <p>Chargement des nuits…</p>}
            {erreurHistorique && <p role="alert">Historique indisponible. <button onClick={chargerNuits} disabled={enCours}>Réessayer</button></p>}
            {!chargement && !erreurHistorique && nuits.length === 0 && <p>Aucune nuit enregistrée.</p>}
            {nuits.map(nuit => (
              <article className="nuit" key={nuit.id}>
                <div className="titre-nuit">
                  <h3>Nuit du {afficherDate(nuit.bedtime)}</h3>
                  <strong>{afficherDuree(nuit.duree_minutes)}</strong>
                </div>
                <p>Coucher · {nuit.bedtime.slice(11, 16)}</p>
                <p>Réveil · {afficherDate(nuit.wakeup_time)} à {nuit.wakeup_time.slice(11, 16)}</p>
                <p>Qualité · {nuit.quality === null ? 'Non renseignée' : nuit.quality + '/10'}</p>
                {nuit.notes && <p className="note">{nuit.notes}</p>}
                <div className="actions">
                  <button disabled={enCours} onClick={() => modifier(nuit)}>Modifier</button>
                  <button className="supprimer" disabled={enCours} onClick={() => supprimer(nuit.id)}>Supprimer</button>
                </div>
              </article>
            ))}
          </section>
        </div>
      </main>
    </>
  )
}

export default App
