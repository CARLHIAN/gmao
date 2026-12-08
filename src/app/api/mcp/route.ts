import { createMcpHandler } from "mcp-handler";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { outilEquipements, outilMaintenancesAVenir, outilPreter } from "@/lib/mcp/outils";

// Serveur MCP : permet à Claude de consulter le parc et de demander un prêt.
// Les actions sont faites au nom de l'utilisateur « Claude (MCP) » et passent par les mêmes règles que l'interface.

const texte = (t: string, erreur = false) => ({ content: [{ type: "text" as const, text: t }], isError: erreur || undefined });

async function proteger<T>(f: () => Promise<T>, erreur: (m: string) => T): Promise<T> {
  try {
    return await f();
  } catch (e) {
    return erreur(`Erreur technique : ${e instanceof Error ? e.message : String(e)}`);
  }
}

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "equipements",
      {
        title: "Lister les équipements",
        description:
          "Liste les équipements biomédicaux du groupe, avec leur état, leur prêt en cours, leur prochaine maintenance et s'ils sont prêtables maintenant (sinon la raison). Donne aussi un décompte par établissement et par état. Tous les filtres sont facultatifs. Établissements : HPMB, HPVY, HPMV, CLNP (code ou nom).",
        inputSchema: z.object({
          type: z.string().optional().describe("Type d'équipement, par exemple « endoscope », « échographe »"),
          etablissement: z.string().optional().describe("Code (HPMB) ou nom (Beauregard) de l'établissement"),
          etat: z.string().optional().describe("Actif, En stock, En panne, En maintenance ou Réformé"),
        }),
      },
      async (args) => proteger(async () => texte(await outilEquipements(args)), (m) => texte(m, true)),
    );

    server.registerTool(
      "preter",
      {
        title: "Prêter un équipement",
        description:
          "Demande le prêt d'un équipement à un autre établissement. Les règles métier s'appliquent : un équipement en panne, en maintenance, réformé, à la maintenance dépassée ou déjà prêté est refusé, avec la raison. Rapporter le refus tel quel à l'utilisateur, sans le contourner.",
        inputSchema: z.object({
          equipement: z.string().describe("Numéro d'inventaire, par exemple HPMB-0108"),
          destination: z.string().describe("Établissement emprunteur : code (HPVY) ou nom"),
          retour_prevu: z.string().describe("Date de retour prévue, AAAA-MM-JJ, postérieure à aujourd'hui"),
          service: z.string().optional().describe("Service emprunteur, par exemple « Bloc opératoire »"),
        }),
      },
      async (args) =>
        proteger(
          async () => {
            const r = await outilPreter(args);
            return texte(r.texte, r.refus);
          },
          (m) => texte(m, true),
        ),
    );

    server.registerTool(
      "maintenances_a_venir",
      {
        title: "Maintenances à venir",
        description:
          "Liste les maintenances en retard puis celles prévues dans les prochains jours (15 par défaut), pour tout le groupe ou un établissement.",
        inputSchema: z.object({
          jours: z.number().int().min(0).max(365).optional().describe("Horizon en jours, 15 par défaut"),
          etablissement: z.string().optional().describe("Code ou nom de l'établissement"),
        }),
      },
      async (args) => proteger(async () => texte(await outilMaintenancesAVenir(args)), (m) => texte(m, true)),
    );
  },
  { serverInfo: { name: "gmao-logimed", version: "1.0.0" } },
);

/** Jeton attendu en « Authorization: Bearer … » ou, pour les connecteurs qui n'acceptent qu'une URL, en « ?cle=… ». */
function autorise(req: Request): boolean {
  const attendu = process.env.MCP_TOKEN?.trim();
  if (!attendu) return false; // sans jeton configuré, le serveur reste fermé
  const entete = req.headers.get("authorization");
  const fourni = (entete?.match(/^Bearer\s+(.+)$/i)?.[1] ?? new URL(req.url).searchParams.get("cle") ?? "").trim();
  const a = Buffer.from(fourni);
  const b = Buffer.from(attendu);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function route(req: Request): Promise<Response> {
  if (!autorise(req)) {
    return Response.json(
      { error: process.env.MCP_TOKEN?.trim() ? "Jeton MCP absent ou invalide." : "MCP_TOKEN n'est pas configuré sur le serveur." },
      { status: 401 },
    );
  }
  return handler(req);
}

export { route as GET, route as POST, route as DELETE };
