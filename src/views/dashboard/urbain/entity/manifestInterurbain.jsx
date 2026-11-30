import React, { useState } from "react"
import { useSelector } from "react-redux"
import { Alert, Button, Card, CardBody, FormGroup, Input, Label, Spinner, Table } from "reactstrap"
import WorkspacePage from "../../../../components/urbain/WorkspacePage"
import { ManifestProvider, useManifestes } from "../../../../contexts/manifestContext"

const lineName = line => [line?.principale?.libelle, line?.secondaire?.libelle].filter(Boolean).join(" / ") || "—"
const personName = person => [person?.nom, person?.post_nom, person?.prenom].filter(Boolean).join(" ") || "—"
const dateTime = value => value?.replace(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2}).*$/, "$3/$2/$1 à $4") || "—"
const statuses = { STARTED: "En cours", FINISHED: "Terminé", COMPLETED: "Terminé", CANCELLED: "Annulé" }

const ManifestDetails = ({ manifest }) => {
  const { voyage, passagers, totaux } = manifest
  const fields = [
    ["Trajet", lineName(voyage.tarif?.ligne)],
    ["Bus", voyage.bus?.num_bus || voyage.bus?.id || "—"],
    ["Statut", statuses[voyage.status] || voyage.status || "—"],
    ["Départ réel", dateTime(voyage.date_debut_reelle)],
    ["Fin réelle", dateTime(voyage.date_fin_reelle)],
    ["Agent au départ", personName(voyage.agents?.debut)],
    ["Agent à l’arrivée", personName(voyage.agents?.fin)],
    ["Personnes embarquées", totaux?.personnes ?? "—"],
    ["Bagages enregistrés pour le voyage", totaux?.bagages_enregistres_voyage ?? "—"]
  ]
  return (
    <>
      <h2 className="h4">Voyage nº {voyage.id}</h2>
      <dl className="row">
        {fields.map(([label, value]) => (
          <React.Fragment key={label}>
            <dt className="col-sm-4">{label}</dt><dd className="col-sm-8">{value}</dd>
          </React.Fragment>
        ))}
      </dl>
      <h3 className="h5">Passagers embarqués</h3>
      {passagers?.length ? (
        <Table responsive>
          <thead><tr>
            {["Passager", "Billet", "Destination", "Enfants", "Bagages", "Paiement du billet"].map(label => (
              <th key={label} scope="col">{label}</th>
            ))}
          </tr></thead>
          <tbody>
            {passagers.map(({ client, reservation, destination, enfants, bagages, paiement_billet: payment }) => (
              <tr key={reservation.id}>
                <td>{personName(client)}</td>
                <td>{reservation.ticket?.numero || reservation.numero_ticket || "—"}</td>
                <td>{lineName(destination?.ligne)}</td>
                <td>{enfants?.map(child => child.nom_complet).filter(Boolean).join(", ") || enfants?.length || 0}</td>
                <td>{bagages?.length ?? 0}</td>
                <td>{payment?.libelle || "—"}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : <p className="mb-0">Aucun passager embarqué.</p>}
    </>
  )
}

const ManifestWorkspace = ({ agency }) => {
  const { manifestes, loading, error, reload } = useManifestes()
  const [selectedId, setSelectedId] = useState("")
  const manifest = manifestes.find(item => String(item.voyage.id) === selectedId) || manifestes[0]

  return (
    <WorkspacePage
      title="Manifestes interurbains"
      category="Transport"
      description={agency?.nom ? "Voyages de l’agence " + agency.nom : "Voyages de votre agence"}
      links={[{ label: "Accueil", to: "/accueil-agence" }]}
    >
      <Card><CardBody>
        <Button color="primary" outline size="sm" onClick={reload} disabled={loading} className="mb-1">Actualiser</Button>
        {loading && <div role="status"><Spinner size="sm" className="mr-50" />Chargement des manifestes…</div>}
        {error && <Alert color="danger" role="alert">{error}</Alert>}
        {!loading && !error && !manifest && <p className="mb-0">Aucun manifeste pour cette agence.</p>}
        {manifest && (
          <>
            <FormGroup>
              <Label for="manifest-voyage">Voyage</Label>
              <Input id="manifest-voyage" type="select" value={String(manifest.voyage.id)} onChange={event => setSelectedId(event.target.value)}>
                {manifestes.map(({ voyage }) => (
                  <option key={voyage.id} value={voyage.id}>
                    {voyage.id} · {lineName(voyage.tarif?.ligne)} · {dateTime(voyage.date_debut_reelle)}
                  </option>
                ))}
              </Input>
            </FormGroup>
            <ManifestDetails manifest={manifest} />
          </>
        )}
      </CardBody></Card>
    </WorkspacePage>
  )
}

const ManifestInterurbain = () => {
  const agency = useSelector(state => state.auth.login.values?.agency)
  return <ManifestProvider key={agency?.id}><ManifestWorkspace agency={agency} /></ManifestProvider>
}

export default ManifestInterurbain
