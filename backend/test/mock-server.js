// Throwaway integration-test harness: fakes just enough of the Jellyfin and
// TMDB HTTP APIs to exercise the real backend code end-to-end without any
// external network access. Not part of the shipped app.
const express = require("express");

const EPISODE_ID = "ep-1";
const MOVIE_ID = "mv-1";
const PERSON_GUEST_ID = "person-guest";
const PERSON_ACTOR_ID = "person-actor";

function jellyfin() {
  const app = express();
  app.use(express.json());

  app.post("/Users/AuthenticateByName", (req, res) => {
    const { Username, Pw } = req.body;
    if (Username === "jo" && Pw === "correct-horse") {
      return res.json({
        User: { Id: "user-1", Name: "jo" },
        AccessToken: "fake-access-token",
        ServerId: "server-1",
      });
    }
    res.status(401).json({ error: "Invalid credentials" });
  });

  app.get("/Users/:userId/Items/Resume", (req, res) => {
    res.json({
      Items: [
        {
          Id: EPISODE_ID,
          Name: "The One With The Guest Star",
          Type: "Episode",
          SeriesId: "series-1",
          SeriesName: "Test Show",
          ParentIndexNumber: 3,
          IndexNumber: 7,
          ProductionYear: 2024,
          Overview: "Something happens.",
          ImageTags: { Primary: "tag1" },
          BackdropImageTags: ["tag2"],
          UserData: { PlayedPercentage: 42.5 },
        },
      ],
    });
  });

  app.get("/Users/:userId/Items/:itemId", (req, res) => {
    const { itemId } = req.params;
    if (itemId === EPISODE_ID) {
      return res.json({
        Id: EPISODE_ID,
        Name: "The One With The Guest Star",
        Type: "Episode",
        SeriesId: "series-1",
        SeriesName: "Test Show",
        ParentIndexNumber: 3,
        IndexNumber: 7,
        ProductionYear: 2024,
        Overview: "Something happens.",
        ImageTags: { Primary: "tag1" },
        // Deliberately no BackdropImageTags - simulates the common case where
        // an episode has no fanart of its own, only the parent series does.
        ParentBackdropItemId: "series-1",
        ParentBackdropImageTags: ["series-backdrop-tag"],
        People: [
          { Id: PERSON_ACTOR_ID, Name: "Regular Actor", Role: "Lead", Type: "Actor" },
          {
            Id: PERSON_GUEST_ID,
            Name: "Famous Guest",
            Role: "Mysterious Stranger",
            Type: "GuestStar",
          },
        ],
      });
    }
    res.status(404).json({ error: "not found" });
  });

  app.get("/Users/:userId/Items", (req, res) => {
    // Used both for /history and for "other library credits" lookups.
    if (req.query.PersonIds) {
      return res.json({
        Items: [
          { Id: "other-1", Name: "Some Other Show", Type: "Series", ProductionYear: 2019 },
        ],
      });
    }
    res.json({
      Items: [
        {
          Id: MOVIE_ID,
          Name: "A Watched Movie",
          Type: "Movie",
          ProductionYear: 2022,
          ImageTags: { Primary: "tag3" },
          UserData: { Played: true, LastPlayedDate: "2026-08-01T00:00:00Z" },
        },
      ],
    });
  });

  app.get("/Items/:id/Images/:type", (req, res) => {
    res.setHeader("Content-Type", "image/png");
    res.status(200).end(Buffer.from("fake-image-bytes"));
  });

  return app;
}

function tmdb() {
  const app = express();
  app.get("/search/person", (req, res) => {
    res.json({
      results: [
        { id: 999, name: req.query.query, profile_path: "/fake.jpg", popularity: 50 },
      ],
    });
  });
  app.get("/person/:id", (req, res) => {
    res.json({
      id: Number(req.params.id),
      biography: "A very talented performer.",
      combined_credits: {
        cast: [
          {
            title: "Some Movie",
            character: "Themselves",
            release_date: "2020-01-01",
            popularity: 10,
            media_type: "movie",
          },
        ],
      },
    });
  });
  return app;
}

const jfPort = 18096;
const tmdbPort = 18500;
jellyfin().listen(jfPort, () => console.log(`mock jellyfin on ${jfPort}`));
tmdb().listen(tmdbPort, () => console.log(`mock tmdb on ${tmdbPort}`));
