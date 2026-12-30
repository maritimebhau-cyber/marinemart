<?php
// Entry point for Hostinger's PHP/HTML plan. Next.js uses app/page.tsx.
declare(strict_types=1);

function escapeHtml(string $text): string
{
    return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function categoryLink(array $category): string
{
    return '/categories/' . $category['slug'];
}

function renderCard(array $category): void
{
    $services = $category['services'];
    ?>
    <a class="card" href="<?= categoryLink($category) ?>"
       data-search="<?= escapeHtml($category['name'] . ' ' . implode(' ', $services)) ?>">
        <div class="cover">
            <img loading="lazy" src="<?= escapeHtml($category['image']) ?>" alt="">
        </div>
        <div class="body">
            <h3><?= escapeHtml($category['name']) ?> <span class="arrow" aria-hidden="true">&rarr;</span></h3>
            <p><?= escapeHtml(implode(' · ', array_slice($services, 0, 3))) ?></p>
            <span class="more"><?= count($services) ?> services</span>
        </div>
    </a>
    <?php
}

$defaults = json_decode(
    file_get_contents(__DIR__ . '/app/component/Home/categoryDefaults.json'),
    true, 512, JSON_THROW_ON_ERROR
);
$categories = [];
foreach ($defaults as $item) {
    // Match toCategorySlug in app/component/Home/marineCategories.ts.
    $slug = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($item['name'])), '-');
    $categories[$slug] = $item + ['slug' => $slug];
}

$path = rtrim(explode('?', $_SERVER['REQUEST_URI'], 2)[0], '/');
$isHome = $path === '' || $path === '/index.php';
$isIndex = $path === '/services';
$category = null;
if (preg_match('~^/categories/([a-z0-9-]+)$~', $path, $match)) {
    $id = $match[1];
    if ($id === 'shipbuilding' || $id === 'shipbuilding-shipyard') {
        $id = 'shipbuilding-ship-yard';
    }
    $category = $categories[$id] ?? null;
}

if ($isHome) {
    $title = 'Maritime categories and services';
    $description = 'Search maritime services from shipbuilding and engineering to port operations.';
    $count = count($categories);
} elseif ($isIndex) {
    $title = 'Services A–Z';
    $description = 'Browse marine services in alphabetical order and open their categories.';
    $services = [];
    foreach ($categories as $item) {
        foreach ($item['services'] as $position => $name) {
            $services[] = [
                'name' => $name,
                'category' => $item['name'],
                'url' => categoryLink($item) . '#service-' . ($position + 1),
            ];
        }
    }
    usort($services, static fn($a, $b) => strcasecmp($a['name'], $b['name']));
    $count = count($services);
} elseif ($category) {
    $title = $category['name'];
    $description = $category['description'] ?? '';
    $all = array_values($categories);
    $current = array_search($category['slug'], array_keys($categories), true);
    $more = array_slice(array_merge($all, $all), $current + 1, min(3, count($all) - 1));
} else {
    http_response_code(404);
    $title = 'Category not found';
    $description = 'Browse the MarineMart directory to find a service.';
}
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= escapeHtml($title) ?> | MarineMart</title>
    <meta name="description" content="<?= escapeHtml($description) ?>">
    <link rel="icon" href="/images/marinemart.png">
    <link rel="stylesheet" href="/hostinger/site.css">
    <script defer src="/hostinger/search.js"></script>
</head>
<body id="top">
<a class="skip" href="#content">Skip to content</a>
<header>
    <div class="wrap bar">
        <a class="brand" href="/" aria-label="MarineMart home">
            <span class="ship"><img src="/images/marinemart.png" alt=""></span>Marine<span>Mart</span>
        </a>
        <nav aria-label="Main">
            <a href="/#directory" <?= $isHome ? 'aria-current="page"' : '' ?>>Categories</a>
            <a href="/services" <?= $isIndex ? 'aria-current="page"' : '' ?>>Services A–Z</a>
        </nav>
    </div>
</header>
<main id="content">
<?php if ($isHome || $isIndex): ?>
    <section class="hero<?= $isIndex ? ' compact' : '' ?>">
        <div class="wrap">
            <h1><?= $isIndex ? 'Services A–Z' : 'Find maritime services' ?></h1>
            <form role="search" class="search" hidden>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
                <input name="q" type="search" aria-label="Search categories or services"
                       placeholder="<?= $isIndex ? 'Search for a service' : 'Search categories or services' ?>">
                <button type="submit">Search</button>
            </form>
            <?php if ($isHome): ?>
                <div class="quick">Explore
                    <?php foreach (['dry-docking', 'ship-broking', 'marine-supply'] as $slug): ?>
                        <?php if (isset($categories[$slug])): ?>
                            <a href="<?= categoryLink($categories[$slug]) ?>"><?= escapeHtml($categories[$slug]['name']) ?></a>
                        <?php endif; ?>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </div>
    </section>
    <div class="wrap listing">
        <div class="row" id="directory">
            <h2><?= $isIndex ? 'All services' : 'Maritime categories' ?></h2>
            <div class="count">
                <span role="status" data-count><?= $count ?> <?= $isIndex ? 'entries' : 'categories' ?></span>
                <button type="button" class="reset" hidden>Clear search</button>
            </div>
        </div>
        <p hidden class="empty">No matches. Try another service or category.</p>
        <?php if ($isIndex): ?>
            <ul class="index">
                <?php foreach ($services as $service): ?>
                    <li data-search="<?= escapeHtml($service['name'] . ' ' . $service['category']) ?>">
                        <a href="<?= escapeHtml($service['url']) ?>">
                            <strong><?= escapeHtml($service['name']) ?></strong>
                            <span><?= escapeHtml($service['category']) ?></span>
                        </a>
                    </li>
                <?php endforeach; ?>
            </ul>
        <?php else: ?>
            <div class="grid">
                <?php foreach ($categories as $item) renderCard($item); ?>
            </div>
        <?php endif; ?>
    </div>
<?php elseif ($category): ?>
    <div class="wrap inner">
        <a class="back" href="/#directory"><span aria-hidden="true">&larr;</span> All categories</a>
        <div class="detail">
            <div><h1><?= escapeHtml($title) ?></h1><p><?= escapeHtml($description) ?></p></div>
            <img src="<?= escapeHtml($category['image']) ?>" alt="">
        </div>
        <section>
            <h2>Services</h2>
            <ul class="items">
                <?php foreach ($category['services'] as $position => $service): ?>
                    <li id="service-<?= $position + 1 ?>"><?= escapeHtml($service) ?></li>
                <?php endforeach; ?>
            </ul>
        </section>
        <section>
            <h2>Explore more categories</h2>
            <div class="grid">
                <?php foreach ($more as $item) renderCard($item); ?>
            </div>
        </section>
    </div>
<?php else: ?>
    <div class="wrap inner">
        <h1>Category not found</h1>
        <a class="back" href="/#directory">Browse all categories</a>
    </div>
<?php endif; ?>
</main>
<footer><div class="wrap bar"><b>MarineMart</b><a href="#top">Back to top &uarr;</a></div></footer>
</body>
</html>
