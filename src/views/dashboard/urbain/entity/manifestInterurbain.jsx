import React, { useState } from "react"
import { useSelector } from "react-redux"
import { Alert, Button, Card, CardBody, FormGroup, Input, Label, Spinner, Table } from "reactstrap"
import logo from "../../../../assets/img/logo/logo.png"
import "./manifestInterurbain.css"
import WorkspacePage from "../../../../components/urbain/WorkspacePage"
import { ManifestProvider, useManifestes } from "../../../../contexts/manifestContext"

const lineName = line => [line?.principale?.libelle, line?.secondaire?.libelle].filter(Boolean).join(" / ") || "—"
const personName = person => [person?.nom, person?.post_nom, person?.prenom].filter(Boolean).join(" ") || "—"
const dateTime = value => value?.replace(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2}).*$/, "$3/$2/$1 à $4") || "—"
const dateOnly = value => value?.replace(/^(\d{4})-(\d{2})-(\d{2}).*$/, "$3/$2/$1") || "—"
const columns = ["Nº", "Passagers", "Billet", "Sexe", "Téléphone", "Provenance", "Destination", "Montant", "Enfants"]

const getCity = (line, key) => line?.secondaire?.[key]?.libelle || line?.principale?.[key]?.libelle
const formatAmount = (amount, currency) => {
  if (amount == null || amount === "" || !Number.isFinite(Number(amount))) return "—"
  const formatted = Number(amount).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return currency ? `${formatted} ${currency}` : formatted
}

const ManifestDetails = ({ manifest }) => {
  const { voyage, passagers } = manifest
  const driver = voyage.agents?.debut
  const voyageLine = voyage.tarif?.ligne

  return (
    <section className="travel-manifest" aria-labelledby="travel-manifest-title">
      <header className="travel-manifest__header">
        <div className="travel-manifest__brand">
          <img src={logo} alt="Trans-Academia" />
          <span>Direction des opérations</span>
        </div>
        <h2 id="travel-manifest-title" className="h4 travel-manifest__title">Manifeste de voyage / Passagers</h2>
        <dl className="travel-manifest__meta">
          <div><dt>Date</dt><dd>{dateOnly(voyage.date_debut_reelle)}</dd></div>
          <div><dt>Conducteur</dt><dd>{[personName(driver), driver?.fonction].filter(Boolean).join(" · ")}</dd></div>
        </dl>
      </header>
      <Table responsive className="travel-manifest__table" aria-label="Passagers embarqués">
        <thead>
          <tr>{columns.map(label => <th key={label} scope="col">{label}</th>)}</tr>
        </thead>
        <tbody>
          {passagers?.length ? passagers.map(({ client, reservation, destination, enfants, paiement_billet: payment }, index) => {
            const line = destination?.ligne
            return (
              <tr key={reservation?.id ?? index}>
                <th scope="row">{index + 1}</th>
                <td>{personName(client)}</td>
                <td>{reservation?.ticket?.numero || reservation?.numero_ticket || "—"}</td>
                <td>{client?.sexe || "—"}</td>
                <td>{client?.telephone ?? "—"}</td>
                <td>{getCity(line, "ville_depart") || getCity(voyageLine, "ville_depart") || "—"}</td>
                <td>{getCity(line, "ville_arrivee") || getCity(voyageLine, "ville_arrivee") || "—"}</td>
                <td className="text-nowrap text-right">{formatAmount(payment?.montant_total ?? reservation?.montants?.montant_total, payment?.devise?.code)}</td>
                <td>{enfants?.map(child => child.nom_complet).filter(Boolean).join(", ") || enfants?.length || "—"}</td>
              </tr>
            )
          }) : <tr><td colSpan={columns.length}>Aucun passager embarqué.</td></tr>}
        </tbody>
      </Table>
    </section>
  )
}

const ManifestWorkspace = ({ agency, isAdmin }) => {
  const { manifestes, loading, error, reload } = useManifestes()
  const [selectedId, setSelectedId] = useState("")
  const [agencyId, setAgencyId] = useState("")
  const agencies = new Map()
  if (isAdmin) {
    for (const { voyage } of manifestes) {
      const agency = voyage.agence
      if (agency?.id != null) agencies.set(String(agency.id), agency.libelle || `Agence nº ${agency.id}`)
    }
  }
  const activeAgencyId = agencies.has(agencyId) ? agencyId : ""
  const voyages = activeAgencyId
    ? manifestes.filter(({ voyage }) => String(voyage.agence?.id) === activeAgencyId)
    : manifestes
  const manifest = voyages.find(item => String(item.voyage.id) === selectedId) || voyages[0]

  return (
    <WorkspacePage
      title="Manifestes interurbains"
      category="Transport"
      description={isAdmin ? "Consultez les manifestes de voyage par agence." : agency?.nom ? "Voyages de l’agence " + agency.nom : "Voyages de votre agence"}
      links={[{ label: "Accueil", to: isAdmin ? "/dashboard" : "/accueil-agence" }]}
    >
      <Card><CardBody>
        <Button color="primary" outline size="sm" onClick={reload} disabled={loading} className="mb-1">Actualiser</Button>
        {loading && <div role="status"><Spinner size="sm" className="mr-50" />Chargement des manifestes…</div>}
        {error && <Alert color="danger" role="alert">{error}</Alert>}
        {!loading && !error && !manifest && <p className="mb-0">Aucun manifeste disponible.</p>}
        {manifest && (
          <>
            {isAdmin && (
              <FormGroup>
                <Label for="manifest-agence">Agence</Label>
                <Input id="manifest-agence" type="select" value={activeAgencyId} onChange={event => {
                  setAgencyId(event.target.value)
                  setSelectedId("")
                }}>
                  <option value="">Toutes les agences</option>
                  {Array.from(agencies, ([id, label]) => <option key={id} value={id}>{label}</option>)}
                </Input>
              </FormGroup>
            )}
            <FormGroup>
              <Label for="manifest-voyage">Voyage</Label>
              <Input id="manifest-voyage" type="select" value={String(manifest.voyage.id)} onChange={event => setSelectedId(event.target.value)}>
                {voyages.map(({ voyage }) => (
                  <option key={voyage.id} value={voyage.id}>
                    {voyage.id}{isAdmin && voyage.agence?.libelle ? " · " + voyage.agence.libelle : ""} · {lineName(voyage.tarif?.ligne)} · {dateTime(voyage.date_debut_reelle)}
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
  const role = useSelector(state => state.auth.login.userRole)
  return (
    <ManifestProvider key={`${role}:${agency?.id ?? ""}`}>
      <ManifestWorkspace agency={agency} isAdmin={role === "admin"} />
    </ManifestProvider>
  )
}

export default ManifestInterurbain
