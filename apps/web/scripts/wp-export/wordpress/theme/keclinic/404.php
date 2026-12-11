<?php
get_header();
$ar = function_exists('kc_lang') && kc_lang() === 'ar';
?>
<main class="overflow-x-clip">
	<section class="relative overflow-hidden bg-ink pb-24 pt-40 text-center text-white">
		<div class="container-x relative">
			<p class="text-sm text-white/50">404</p>
			<h1 class="h-display mt-4"><?php echo $ar ? 'الصفحة دي مش موجودة' : 'This page does not exist'; ?></h1>
			<a href="<?php echo esc_url(home_url($ar ? '/ar' : '/')); ?>" class="btn-brand mt-8 inline-flex px-7 py-3.5"><?php echo $ar ? 'الرئيسية' : 'Home'; ?></a>
		</div>
	</section>
</main>
<?php
get_footer();
